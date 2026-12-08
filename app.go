package main

import (
	"archive/zip"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

const hoi4AppID = "394360"

type ModInfo struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	PreviewURL string `json:"previewUrl"`
}

type App struct {
	ctx    context.Context
	client *http.Client
}

func NewApp() *App {
	return &App{
		client: &http.Client{
			Timeout: 60 * time.Second,
		},
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// SelectTargetDir abre el selector nativo de carpetas (útil para rutas Windows o drive_c en Linux).
func (a *App) SelectTargetDir(defaultPath string) (string, error) {
	return runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{
		Title:            "Selecciona la carpeta mod de Hearts of Iron IV",
		DefaultDirectory: defaultPath,
	})
}

// SearchMods permite buscar por ID numérico exacto o por texto en el Workshop de HOI4.
func (a *App) SearchMods(query string) ([]ModInfo, error) {
	trimmed := strings.TrimSpace(query)
	if trimmed == "" {
		return nil, errors.New("introduce un ID o nombre de mod")
	}

	if _, err := strconv.ParseUint(trimmed, 10, 64); err == nil {
		info, err := a.fetchModByID(trimmed)
		if err != nil {
			return nil, err
		}
		return []ModInfo{info}, nil
	}

	return a.searchModsByName(trimmed)
}

func (a *App) fetchModByID(modID string) (ModInfo, error) {
	endpoint := fmt.Sprintf("https://steamcommunity.com/sharedfiles/filedetails/?id=%s", url.QueryEscape(modID))
	req, err := http.NewRequestWithContext(a.ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return ModInfo{}, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0")

	resp, err := a.client.Do(req)
	if err != nil {
		return ModInfo{}, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return ModInfo{}, fmt.Errorf("steam devolvió estado %d", resp.StatusCode)
	}

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return ModInfo{}, err
	}
	html := string(bodyBytes)

	title := extractBetween(html, `<div class="workshopItemTitle">`, `</div>`)
	if title == "" {
		title = "Mod " + modID
	}

	preview := extractBetween(html, `<img id="previewImageMain" src="`, `"`)
	if preview == "" {
		preview = extractBetween(html, `<img id="previewImage" src="`, `"`)
	}

	return ModInfo{
		ID:         strings.TrimSpace(modID),
		Title:      strings.TrimSpace(title),
		PreviewURL: strings.TrimSpace(preview),
	}, nil
}

func (a *App) searchModsByName(name string) ([]ModInfo, error) {
	u := fmt.Sprintf(
		"https://steamcommunity.com/workshop/browse/?appid=%s&searchtext=%s&browsesearch=toprated&section=readytouseitems&actualsort=toprated&p=1",
		hoi4AppID,
		url.QueryEscape(name),
	)

	req, err := http.NewRequestWithContext(a.ctx, http.MethodGet, u, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0")

	resp, err := a.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("error buscando en workshop (HTTP %d)", resp.StatusCode)
	}

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	html := string(bodyBytes)

	idRegex := regexp.MustCompile(`data-publishedfileid="(\d+)"`)
	matches := idRegex.FindAllStringSubmatch(html, 12)

	seen := make(map[string]bool)
	results := make([]ModInfo, 0, len(matches))

	for _, m := range matches {
		id := m[1]
		if seen[id] {
			continue
		}
		seen[id] = true

		// Intenta sacar título cercano al bloque del ID
		idx := strings.Index(html, `data-publishedfileid="`+id+`"`)
		chunk := html[idx:minInt(len(html), idx+2500)]
		title := extractBetween(chunk, `class="workshop_item_title ellipsis">`, `</div>`)
		if title == "" {
			title = "Mod " + id
		}
		img := extractBetween(chunk, `class="workshop_item_preview_image" src="`, `"`)

		results = append(results, ModInfo{
			ID:         id,
			Title:      strings.TrimSpace(title),
			PreviewURL: strings.TrimSpace(img),
		})
	}

	return results, nil
}

// InstallModFromZip extrae un zip local o descargado hacia <targetDir>/<modID>/ y crea <targetDir>/<modID>.mod.
// Aquí puedes conectar el proveedor de descarga del ZIP según el método elegido.
func (a *App) InstallModFromZip(zipPath string, modID string, modTitle string, targetDir string) (string, error) {
	if strings.TrimSpace(modID) == "" {
		return "", errors.New("modID vacío")
	}
	if strings.TrimSpace(targetDir) == "" {
		return "", errors.New("carpeta de destino vacía")
	}

	modFolder := filepath.Join(targetDir, modID)
	if err := os.MkdirAll(modFolder, 0o755); err != nil {
		return "", err
	}

	if err := unzipSafe(zipPath, modFolder); err != nil {
		return "", err
	}

	// Si el mod trae un descriptor.mod dentro de su carpeta, úsalo como base; si no, genera uno mínimo.
	descriptorPath := filepath.Join(modFolder, "descriptor.mod")
	content := buildModFileContent(modTitle, modID, descriptorPath)

	outModFile := filepath.Join(targetDir, modID+".mod")
	if err := os.WriteFile(outModFile, []byte(content), 0o644); err != nil {
		return "", err
	}

	return modFolder, nil
}

func buildModFileContent(title, modID, descriptorPath string) string {
	relPath := fmt.Sprintf("mod/%s", modID)
	rawDesc, err := os.ReadFile(descriptorPath)
	if err != nil {
		return fmt.Sprintf("version=\"1.0\"\ntags={}\nname=%q\npath=%q\nremote_file_id=%q\n", title, relPath, modID)
	}

	lines := strings.Split(string(rawDesc), "\n")
	filtered := make([]string, 0, len(lines)+1)
	hasPath := false

	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "path=") {
			filtered = append(filtered, fmt.Sprintf("path=%q", relPath))
			hasPath = true
			continue
		}
		filtered = append(filtered, line)
	}

	if !hasPath {
		filtered = append(filtered, fmt.Sprintf("path=%q", relPath))
	}

	return strings.Join(filtered, "\n") + "\n"
}

func unzipSafe(src, dest string) error {
	r, err := zip.OpenReader(src)
	if err != nil {
		return err
	}
	defer r.Close()

	cleanDest := filepath.Clean(dest) + string(os.PathSeparator)

	for _, f := range r.File {
		targetPath := filepath.Join(dest, f.Name)
		cleanTarget := filepath.Clean(targetPath)

		if !strings.HasPrefix(cleanTarget+string(os.PathSeparator), cleanDest) && cleanTarget != filepath.Clean(dest) {
			return fmt.Errorf("ruta zip no segura: %s", f.Name)
		}

		if f.FileInfo().IsDir() {
			if err := os.MkdirAll(cleanTarget, 0o755); err != nil {
				return err
			}
			continue
		}

		if err := os.MkdirAll(filepath.Dir(cleanTarget), 0o755); err != nil {
			return err
		}

		rc, err := f.Open()
		if err != nil {
			return err
		}

		outFile, err := os.OpenFile(cleanTarget, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, f.Mode())
		if err != nil {
			rc.Close()
			return err
		}

		_, err = io.Copy(outFile, rc)
		rc.Close()
		outFile.Close()
		if err != nil {
			return err
		}
	}

	return nil
}

func extractBetween(s, start, end string) string {
	i := strings.Index(s, start)
	if i == -1 {
		return ""
	}
	rest := s[i+len(start):]
	j := strings.Index(rest, end)
	if j == -1 {
		return ""
	}
	return rest[:j]
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// Helper opcional para depurar estructuras desde el frontend si hace falta.
func toJSON(v any) string {
	b, _ := json.Marshal(v)
	return string(b)
}
