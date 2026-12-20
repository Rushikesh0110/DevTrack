const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. Please login."
            });
        }

        const token = authHeader.slice(7).trim();

        if (!token || token.includes(" ")) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Internal server error"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        const userId = decoded.userId ?? decoded.id;

        if (!userId) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        req.user = {
            ...decoded,
            id: userId
        };

        return next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = protect;