export namespace main {
	
	export class ModInfo {
	    id: string;
	    title: string;
	    previewUrl: string;
	
	    static createFrom(source: any = {}) {
	        return new ModInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.previewUrl = source["previewUrl"];
	    }
	}

}

