const express = require("express");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const JWT_SECRET = "your_secret_key";

const users = [
  { id: 1, username: "admin", password: "admin123", role: "Admin" },
  { id: 2, username: "mod", password: "mod123", role: "Moderator" },
  { id: 3, username: "user", password: "user123", role: "User" }
];

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Access Denied. No Token Provided." });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid or Expired Token" });
    req.user = user;
    next();
  });
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: You don’t have permission to access this resource." });
    }
    next();
  };
}

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid Credentials" });

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

  res.json({ message: "Login Successful", token });
});

app.get("/dashboard", authenticateToken, (req, res) => {
  res.json({ message: Welcome ${req.user.username}!, role: req.user.role });
});

app.get("/admin", authenticateToken, authorizeRoles("Admin"), (req, res) => {
  res.json({ message: "Welcome Admin! You have full access to manage users and system settings." });
});

app.get("/moderator", authenticateToken, authorizeRoles("Admin", "Moderator"), (req, res) => {
  res.json({ message: "Hello Moderator! You can manage content and assist users." });
});

app.get("/user", authenticateToken, authorizeRoles("User", "Moderator", "Admin"), (req, res) => {
  res.json({ message: "Hello User! You can view your profile and perform standard actions." });
});

app.listen(5000, () => console.log("Server running on port 5000"));
