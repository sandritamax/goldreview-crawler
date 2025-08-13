class ViatorRequestBody {
	static Builder = class {
		constructor () {
			this.pageFinish = null;
			this.pageStart = null;
		}

		withPageStart (pageStart) {
			this.pageStart = pageStart;
			return this;
		}

		withPageFinish (pageFinish) {
			this.pageFinish = pageFinish;
			return this;
		}

		build () {
			return new ViatorRequestBody(this);
		}
	};

	static of(obj){
		return new ViatorRequestBody(obj);
	}

	pageFinish;
	pageStart;

	constructor ({ pageFinish = 1, pageStart = 1} = {}) {
		this.pageFinish = pageFinish;
		this.pageStart = pageStart;
	}
}

module.exports = ViatorRequestBody;