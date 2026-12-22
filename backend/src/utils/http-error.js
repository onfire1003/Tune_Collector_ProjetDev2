// Erreur avec un code HTTP et un code machine, comme dans tous les services
export function httpError(message, statusCode, code) {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}
