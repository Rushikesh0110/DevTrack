const mongoose = require("mongoose");
const Task = require("../models/Task");

const allowedFields = [
    "title",
    "description",
    "status",
    "priority",
    "dueDate"
];

// Allow only permitted task fields
const getAllowedFields = (body) => {
    const fields = {};

    for (const field of allowedFields) {
        if (body[field] !== undefined) {
            fields[field] = body[field];
        }
    }

    if (fields.dueDate === "") {
        fields.dueDate = null;
    }

    return fields;
};

const handleError = (res, error, message) => {
    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: "Invalid task data"
        });
    }

    console.error(message, error.name);

    return res.status(500).json({
        message: "Internal server error"
    });
};

// Create task
const createTask = async (req, res) => {
    try {
        const fields = getAllowedFields(req.body || {});

        const task = await Task.create({
            ...fields,
            user: req.user.id
        });

        return res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        return handleError(res, error, "Failed to create task");
    }
};

// Get all tasks
const getTasks = async (req, res) => {
    try {
        const tasks = await Task.find({
            user: req.user.id
        });

        return res.status(200).json({
            message: "Tasks fetched successfully",
            tasks
        });

    } catch (error) {
        return handleError(res, error, "Failed to fetch tasks");
    }
};

// Update task
const updateTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const updates = getAllowedFields(req.body || {});

        const task = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            {
                $set: updates
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.status(200).json({
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        return handleError(res, error, "Failed to update task");
    }
};

// Delete task
const deleteTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.status(200).json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "Failed to delete task");
    }
};

// Get task by ID
const getTaskById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findOne({
            _id: id,
            user: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.status(200).json({
            message: "Task fetched successfully",
            task
        });

    } catch (error) {
        return handleError(res, error, "Failed to fetch task");
    }
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask
};