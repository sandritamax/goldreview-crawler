class ExpediaRequestBody {
	static Builder = class {
		constructor () {
			this.pageSize = null;
			this.pageNumber = null;
			this.sort = null;
		}

		withPageSize (pageSize) {
			this.pageSize = pageSize;
			return this;
		}

		withPageNumber (pageNumber) {
			this.pageNumber = pageNumber;
			return this;
		}

		withSort (sort) {
			this.sort = sort;
			return this;
		}

		build () {
			return new ExpediaRequestBody(this);
		}
	};
	pageSize;
	pageNumber; //start with 0
	sort;

	constructor ({ pageSize = 10, pageNumber = 0, sort = null } = {}) {
		this.pageSize = pageSize;
		this.pageNumber = pageNumber;
		this.sort = sort;
	}

	static of (obj) {
		return new ExpediaRequestBody(obj);
	}
}

module.exports = ExpediaRequestBody;