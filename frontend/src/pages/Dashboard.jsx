
import "./Dashboard.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const initialForm = {
    title: "",
    description: "",
    status: "To Do",
    priority: "Medium",
    dueDate: ""
};

const statuses = ["To Do", "In Progress", "Completed"];

const priorityOrder = {
    Low: 1,
    Medium: 2,
    High: 3
};

function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [sortBy, setSortBy] = useState("newest");
    const [viewMode, setViewMode] = useState("list");

    const [draggedId, setDraggedId] = useState(null);
    const [dragOverStatus, setDragOverStatus] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);

    const navigate = useNavigate();

    // Fetch tasks
    useEffect(() => {
        const fetchTasks = async () => {
            try {
                const response = await api.get("/tasks");
                setTasks(response.data.tasks);
            } catch (error) {
                setError("Failed to load tasks");

                if (error.response?.status === 401) {
                    localStorage.removeItem("token");
                    navigate("/login");
                }
            } finally {
                setLoading(false);
            }
        };

        fetchTasks();
    }, [navigate]);

    // Handle form input
    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value
        }));
    };

    // Create or update task
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            if (editingId) {
                const response = await api.put(
                    `/tasks/${editingId}`, form
                );

                setTasks((previous) =>
                    previous.map((task) =>
                        task._id === editingId
                            ? response.data.task
                            : task
                    )
                );
            } else {
                const response = await api.post("/tasks", form);

                setTasks((previous) => [
                    ...previous,
                    response.data.task
                ]);
            }

            setForm(initialForm);
            setEditingId(null);
        } catch (error) {
            setError(
                error.response?.data?.message || "Task save failed"
            );
        }
    };

    // Edit task
    const handleEdit = (task) => {
        setEditingId(task._id);

        setForm({
            title: task.title,
            description: task.description || "",
            status: task.status,
            priority: task.priority,
            dueDate: task.dueDate
                ? task.dueDate.slice(0, 10)
                : ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Delete task
    const handleDelete = async (id) => {
        if (!window.confirm("Delete this task?")) return;

        setError("");

        try {
            await api.delete(`/tasks/${id}`);

            setTasks((previous) =>
                previous.filter((task) => task._id !== id)
            );

            if (editingId === id) {
                setEditingId(null);
                setForm(initialForm);
            }
        } catch (error) {
            setError("Failed to delete task");
        }
    };

    // Update task status
    const handleStatusChange = async (id, status) => {
        const task = tasks.find((item) => item._id === id);

        if (!task || task.status === status || updatingId) {
            return;
        }

        setError("");
        setUpdatingId(id);

        try {
            const response = await api.put(`/tasks/${id}`, {
                status
            });

            setTasks((previous) =>
                previous.map((item) =>
                    item._id === id ? response.data.task : item
                )
            );
        } catch (error) {
            setError("Failed to update task status");
        } finally {
            setUpdatingId(null);
        }
    };

    // Start dragging
    const handleDragStart = (e, id) => {
        e.dataTransfer.setData("text/plain", id);
        e.dataTransfer.effectAllowed = "move";
        setDraggedId(id);
    };

    // Allow dropping
    const handleDragOver = (e, status) => {
        e.preventDefault();

        if (!draggedId) return;

        e.dataTransfer.dropEffect = "move";
        setDragOverStatus(status);
    };

    // Drop task into a column
    const handleDrop = async (e, status) => {
        e.preventDefault();

        const id = e.dataTransfer.getData("text/plain");

        setDraggedId(null);
        setDragOverStatus(null);

        if (!id || !tasks.some((task) => task._id === id)) {
            return;
        }

        await handleStatusChange(id, status);
    };

    // Reset drag state
    const handleDragEnd = () => {
        setDraggedId(null);
        setDragOverStatus(null);
    };

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/login");
    };

    // Task statistics
    const totalTasks = tasks.length;

    const todoTasks = tasks.filter(
        (task) => task.status === "To Do"
    ).length;

    const progressTasks = tasks.filter(
        (task) => task.status === "In Progress"
    ).length;

    const completedTasks = tasks.filter(
        (task) => task.status === "Completed"
    ).length;

    // Completion percentage
    const completionPercentage = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    // Overdue detection
    const isOverdue = (task) => {
        if (!task.dueDate || task.status === "Completed") {
            return false;
        }

        const now = new Date();

        const today = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

        return task.dueDate.slice(0, 10) < today;
    };

    const overdueTasks = tasks.filter(isOverdue).length;

    // Search and filtering
    const filteredTasks = tasks.filter((task) => {
        const matchesSearch = task.title
            .toLowerCase()
            .includes(search.trim().toLowerCase());

        const matchesStatus =
            statusFilter === "All" ||
            task.status === statusFilter;

        const matchesPriority =
            priorityFilter === "All" ||
            task.priority === priorityFilter;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    // Task sorting
    const sortedTasks = [...filteredTasks].sort((a, b) => {
        switch (sortBy) {
            case "newest":
                return new Date(b.createdAt) - new Date(a.createdAt);

            case "oldest":
                return new Date(a.createdAt) - new Date(b.createdAt);

            case "dueDate":
                if (!a.dueDate && !b.dueDate) return 0;
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;

                return new Date(a.dueDate) - new Date(b.dueDate);

            case "priorityHigh":
                return priorityOrder[b.priority] -
                    priorityOrder[a.priority];

            case "priorityLow":
                return priorityOrder[a.priority] -
                    priorityOrder[b.priority];

            default:
                return 0;
        }
    });

    return (
        <div className="dashboard">

            <header className="dashboard-header">
                <div>
                    <h1>DevTrack</h1>
                    <p>Task Management Dashboard</p>
                </div>

                <button
                    className="logout-btn"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </header>

            {error && <p className="error-message">{error}</p>}

            {/* Statistics */}
            <section className="stats-grid">

                <div className="stat-card total">
                    <h3>Total Tasks</h3>
                    <p>{totalTasks}</p>
                </div>

                <div className="stat-card todo">
                    <h3>To Do</h3>
                    <p>{todoTasks}</p>
                </div>

                <div className="stat-card progress">
                    <h3>In Progress</h3>
                    <p>{progressTasks}</p>
                </div>

                <div className="stat-card completed">
                    <h3>Completed</h3>
                    <p>{completedTasks}</p>
                </div>

                <div className="stat-card overdue">
                    <h3>Overdue</h3>
                    <p>{overdueTasks}</p>
                </div>

            </section>

            {/* Completion Progress */}
            <section className="completion-section">

                <div className="completion-header">
                    <h2>Task Completion</h2>
                    <strong>{completionPercentage}%</strong>
                </div>

                <div
                    className="completion-track"
                    role="progressbar"
                    aria-label="Task completion"
                    aria-valuenow={completionPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="completion-fill"
                        style={{ width: `${completionPercentage}%` }}
                    />
                </div>

                <p>
                    {completedTasks} of {totalTasks} tasks completed
                </p>

            </section>

            {/* Create and Edit Form */}
            <section className="form-section">

                <h2>{editingId ? "Edit Task" : "Create Task"}</h2>

                <form onSubmit={handleSubmit}>

                    <input
                        name="title"
                        placeholder="Task title"
                        value={form.title}
                        onChange={handleChange}
                        required
                    />

                    <textarea
                        name="description"
                        placeholder="Description"
                        value={form.description}
                        onChange={handleChange}
                        rows={3}
                    />

                    <label htmlFor="dueDate">Due Date</label>

                    <input
                        id="dueDate"
                        type="date"
                        name="dueDate"
                        value={form.dueDate}
                        onChange={handleChange}
                    />

                    <div className="form-row">

                        <select
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                            aria-label="Task status"
                        >
                            {statuses.map((status) => (
                                <option key={status}>{status}</option>
                            ))}
                        </select>

                        <select
                            name="priority"
                            value={form.priority}
                            onChange={handleChange}
                            aria-label="Task priority"
                        >
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                        </select>

                    </div>

                    <div className="button-row">

                        <button className="save-btn" type="submit">
                            {editingId ? "Update Task" : "Create Task"}
                        </button>

                        {editingId && (
                            <button
                                className="cancel-btn"
                                type="button"
                                onClick={() => {
                                    setEditingId(null);
                                    setForm(initialForm);
                                }}
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>

            </section>

            {/* Task Section */}
            <section className="tasks-section">

                <h2>My Tasks</h2>

                {/* View Toggle */}
                <div className="view-toggle">

                    <button
                        type="button"
                        className={viewMode === "list" ? "active-view" : ""}
                        onClick={() => setViewMode("list")}
                    >
                        List View
                    </button>

                    <button
                        type="button"
                        className={viewMode === "board" ? "active-view" : ""}
                        onClick={() => setViewMode("board")}
                    >
                        Board View
                    </button>

                </div>

                {/* Search, Filters and Sorting */}
                <div className="filter-row">

                    <input
                        type="text"
                        placeholder="Search tasks..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter by status"
                    >
                        <option value="All">All Statuses</option>
                        {statuses.map((status) => (
                            <option key={status}>{status}</option>
                        ))}
                    </select>

                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        aria-label="Filter by priority"
                    >
                        <option value="All">All Priorities</option>
                        <option>Low</option>
                        <option>Medium</option>
                        <option>High</option>
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        aria-label="Sort tasks"
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="dueDate">Due Date</option>
                        <option value="priorityHigh">
                            Priority: High to Low
                        </option>
                        <option value="priorityLow">
                            Priority: Low to High
                        </option>
                    </select>

                    <button
                        className="clear-filter-btn"
                        onClick={() => {
                            setSearch("");
                            setStatusFilter("All");
                            setPriorityFilter("All");
                            setSortBy("newest");
                        }}
                    >
                        Reset Filters
                    </button>

                </div>

                {loading && <p>Loading tasks...</p>}

                {!loading && filteredTasks.length === 0 && (
                    <p>No matching tasks found.</p>
                )}

                {/* List View */}
                {!loading && viewMode === "list" && (
                    <div className="task-grid">

                        {sortedTasks.map((task) => (

                            <div className="task-card" key={task._id}>

                                <h3>{task.title}</h3>

                                <p>{task.description}</p>

                                {task.dueDate && (
                                    <p className={
                                        isOverdue(task) ? "overdue-text" : ""
                                    }>
                                        Due Date: {task.dueDate.slice(0, 10)}
                                    </p>
                                )}

                                {isOverdue(task) && (
                                    <span className="overdue-badge">
                                        Overdue
                                    </span>
                                )}

                                <div className="task-badges">

                                    <span className="status-badge">
                                        {task.status}
                                    </span>

                                    <span className="priority-badge">
                                        {task.priority}
                                    </span>

                                </div>

                                <div className="button-row">

                                    <button
                                        className="edit-btn"
                                        onClick={() => handleEdit(task)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        className="delete-btn"
                                        onClick={() => handleDelete(task._id)}
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        ))}

                    </div>
                )}

                {/* Kanban Board */}
                {!loading && viewMode === "board" && (
                    <>
                        <p className="board-hint">
                            Drag and drop tasks between columns or use
                            the status dropdown.
                        </p>

                        <div className="kanban-board">

                            {statuses.map((status) => {

                                const columnTasks = sortedTasks.filter(
                                    (task) => task.status === status
                                );

                                return (
                                    <div
                                        key={status}
                                        className={`kanban-column ${
                                            dragOverStatus === status
                                                ? "drop-highlight"
                                                : ""
                                        }`}
                                        onDragOver={(e) =>
                                            handleDragOver(e, status)
                                        }
                                        onDragLeave={(e) => {
                                            if (!e.currentTarget.contains(
                                                e.relatedTarget
                                            )) {
                                                setDragOverStatus(null);
                                            }
                                        }}
                                        onDrop={(e) => handleDrop(e, status)}
                                    >

                                        <h3 className="column-heading">
                                            {status}
                                            <span className="column-count">
                                                {columnTasks.length}
                                            </span>
                                        </h3>

                                        {columnTasks.length === 0 && (
                                            <p className="empty-column">
                                                No tasks
                                            </p>
                                        )}

                                        {columnTasks.map((task) => (

                                            <div
                                                key={task._id}
                                                className={`kanban-card ${
                                                    draggedId === task._id
                                                        ? "dragging"
                                                        : ""
                                                }`}
                                                draggable={!updatingId}
                                                onDragStart={(e) =>
                                                    handleDragStart(e, task._id)
                                                }
                                                onDragEnd={handleDragEnd}
                                            >

                                                <h4>{task.title}</h4>

                                                <p>{task.description}</p>

                                                <p>
                                                    Priority: {task.priority}
                                                </p>

                                                {task.dueDate && (
                                                    <p className={
                                                        isOverdue(task)
                                                            ? "overdue-text"
                                                            : ""
                                                    }>
                                                        Due: {task.dueDate.slice(0, 10)}
                                                    </p>
                                                )}

                                                {isOverdue(task) && (
                                                    <span className="overdue-badge">
                                                        Overdue
                                                    </span>
                                                )}

                                                <select
                                                    value={task.status}
                                                    disabled={updatingId === task._id}
                                                    aria-label={`Status of ${task.title}`}
                                                    onChange={(e) =>
                                                        handleStatusChange(
                                                            task._id,
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    {statuses.map((item) => (
                                                        <option key={item}>
                                                            {item}
                                                        </option>
                                                    ))}
                                                </select>

                                                <div className="button-row">

                                                    <button
                                                        className="edit-btn"
                                                        onClick={() => handleEdit(task)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="delete-btn"
                                                        onClick={() =>
                                                            handleDelete(task._id)
                                                        }
                                                    >
                                                        Delete
                                                    </button>

                                                </div>

                                            </div>

                                        ))}

                                    </div>
                                );
                            })}

                        </div>
                    </>
                )}

            </section>

        </div>
    );
}

export default Dashboard;
