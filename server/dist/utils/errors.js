export class HttpError extends Error {
    status;
    details;
    constructor(status, message, details = null) {
        super(message);
        this.status = status;
        this.details = details;
    }
}
export function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=errors.js.map