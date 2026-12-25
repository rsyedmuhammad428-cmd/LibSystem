class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// PostgreSQL error codes -> HTTP. The database is the last line of defence,
// so its constraint violations become useful answers instead of a 500.
const fromPostgres = (err) => {
    switch (err.code) {
        case 'LB400': return [400, err.message]; // raised by issue_book()
        case 'LB409': return [409, err.message];
        case '23505': // unique
            return [409, err.constraint === 'uq_loans_open_copy'
                ? 'That copy was just issued to someone else. Try again'
                : 'That record already exists'];
        case '23503': // foreign key
        case '23001': return [409, 'Another record depends on this one, or a linked record does not exist'];
        case '23502': // not null
        case '23514': // check
        case '22001': // too long
        case '22003': // number out of range
        case '22007': // bad date
        case '22008': return [400, 'One of the values is missing or not valid'];
        default: return null;
    }
};

const notFound = (req, res) => res.status(404).json({ message: 'Not found' });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    const [status, message] = err.status ? [err.status, err.message] : fromPostgres(err) || [];
    if (status) return res.status(status).json({ message });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server' });
};

/** router.param handler: ids must be positive 32-bit integers. */
const parseId = (req, res, next, value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) return next(new HttpError(404, 'Not found'));
    req.id = id;
    next();
};

module.exports = { HttpError, notFound, errorHandler, parseId };
