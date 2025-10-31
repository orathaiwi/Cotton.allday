const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const cors = require("cors");
require("dotenv").config();
// --- [1. GLOBAL SECURITY CONSTANTS & UTILS] ---
const saltRounds = 10; // กำหนดค่า Salt Rounds สำหรับ bcrypt
const FIXED_LOCATION_ID = 2; // กำหนด LocationID เป็น 2 อย่างถาวรตามที่ร้องขอ

// แก้ไข: กำหนดค่าคงที่เหล่านี้ใน Global Scope เพื่อให้ทุก Endpoint ใช้งานได้
const USERNAME_MAX_LENGTH = 50; 
const PASSWORD_MIN_LENGTH = 8; 
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const SKU_MAX_LENGTH = 50; 
const PRODUCT_NAME_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 500;
const MAX_QUANTITY = 100000;
const NAME_MAX_LENGTH = 100;
const DETAIL_MAX_LENGTH = 50;
const CUSTOMER_NAME_MAX_LENGTH = 255;
const PHONE_MAX_LENGTH = 20;
const CONTACT_PERSON_MAX_LENGTH = 100;
const ADDRESS_MAX_LENGTH = 500;
const PHONE_REGEX = /^\+?(\d[\d\s-]*\d|\d)$/;
const EMAIL_REGEX = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
const ALLOWED_USER_ROLES = ['Admin', 'Staff'];
const EMAIL_MAX_LENGTH = 255;

// ---------------------------------------------

/**
 * ตรวจสอบความแข็งแกร่งของรหัสผ่านใหม่
 * @param {string} password - รหัสผ่านที่ผู้ใช้ป้อน
 * @returns {string | null} ข้อความ Error หรือ null ถ้าผ่าน
 */
const validatePassword = (password) => {
    if (password.length < PASSWORD_MIN_LENGTH) {
        return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
    }
    // ใช้ Regular Expression ในการตรวจสอบความซับซ้อน (ตัวอย่าง: ต้องมีตัวอักษรใหญ่/เล็ก, ตัวเลข)
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])/.test(password)) {
        return "Password must include at least one uppercase letter, one lowercase letter, and one number.";
    }
    return null;
};


// --- 2. Initialize Express app and middleware ---
const app = express();
app.use(express.json());
app.use(cors());

// --- 3. Configuration variables ---
// Use a strong, complex, and long key in production
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-that-is-very-long-and-complex-12345";
const port = process.env.PORT || 3000;

// --- Database Connection Pool ---
const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "110863",
    database: process.env.DB_NAME || "cottonallday",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true, 
    timezone: 'Z' 
});

// --- Email Transporter ---
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// --- Middleware to check for a valid JWT token and attach user data to the request ---
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ status: "error", message: "Authentication token is required." });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ status: "error", message: "Invalid or expired token." });
        }
        req.user = user;
        next();
    });
}

// --- Middleware to check user role and authorize access to specific routes ---
function checkRole(allowedRoles = []) {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(403).json({ status: "error", message: "Forbidden: No role assigned." });
        }

        const userRole = req.user.role;
        const hasPermission = allowedRoles.some((role) => role === userRole);

        if (hasPermission) {
            next();
        } else {
            res.status(403).json({
                status: "error",
                message: "Access denied. Your role does not have permission for this action.",
            });
        }
    };
}

// --- 4. API Endpoints ---

/**
 * @route POST /login
 * @desc Authenticates a user and returns a JWT token.
 * @access Public
 */
app.post("/login", async (req, res) => {
    let connection;
    try {
        let { username, password } = req.body;

        // 1. Input Sanitization 
        username = username ? username.trim() : null;
        password = password ? password.trim() : null;

        // 2. Input Validation 
        if (!username || !password) {
            return res.status(400).json({
                status: "error",
                message: "Username and password are required.",
            });
        }

        // 3. Length Validation (ใช้ Global Constants)
        if (username.length > USERNAME_MAX_LENGTH) {
            return res.status(400).json({ 
                status: "error", 
                message: `Username cannot exceed ${USERNAME_MAX_LENGTH} characters.` 
            });
        }

        // 4. Password Minimum Length Check (เพื่อความปลอดภัย, ใช้ข้อความทั่วไปเมื่อมีปัญหา)
        if (password.length < PASSWORD_MIN_LENGTH) {
             return res.status(401).json({ status: "error", message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
        }
        
        connection = await pool.getConnection();

        // 5. Find the user in the database
        const [rows] = await connection.execute(
            "SELECT UserID, PasswordHash, UserRole FROM users WHERE Username = ? AND IsActive = 1",
            [username]
        );

        const user = rows[0];

        // 6. Check if user exists (User Check)
        if (!user) {
            return res.status(401).json({ status: "error", message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
        }

        // 7. Compare the submitted password 
        const passwordMatch = await bcrypt.compare(password, user.PasswordHash);
        if (!passwordMatch) {
            return res.status(401).json({ status: "error", message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
        }

        // 8. Create a JWT token
        const token = jwt.sign({ userId: user.UserID, role: user.UserRole }, JWT_SECRET, {
            expiresIn: "5h", // Token expires in 1 hour
        });

        // 9. Send a success response with the token and user role
        return res.json({ status: "success", token, role: user.UserRole });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            status: "error",
            message: "Failed to authenticate.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route POST /forgot-password
 * @desc Sends an OTP to the user's email to reset their password.
 * @access Public
 */
app.post("/forgot-password", async (req, res) => {
    let connection;
    try {
        let { username } = req.body;

        // 1. Input Sanitization
        username = username ? username.trim() : null;

        // 2. Input Validation
        if (!username) {
            return res.status(400).json({ status: "error", message: "Please provide a username." });
        }

        // 3. Length Validation (ใช้ Global Constants)
        if (username.length > USERNAME_MAX_LENGTH) {
            return res.status(400).json({ 
                status: "error", 
                message: `Username cannot exceed ${USERNAME_MAX_LENGTH} characters.` 
            });
        }

        connection = await pool.getConnection();

        // 4. ค้นหา User
        const [rows] = await connection.execute(
            "SELECT UserID, Username, Email FROM Users WHERE Username = ? AND IsActive = 1",
            [username]
        );

        const user = rows[0];

        // 5. Security Enhancement: การตอบกลับที่ปลอดภัย (Prevent User Enumeration)
        if (!user || !user.Email) {
            console.warn(`Attempted password reset for non-existent or un-email-linked user: ${username}`);
            
            // ส่ง Response ที่เป็น Success เสมอ แต่ไม่ส่งอีเมลจริง
            return res.json({
                status: "success",
                message: "If the user exists and has a linked email, an OTP has been sent.",
            });
        }
        
        // 6. สร้างและบันทึก OTP (ใช้ OTP_LENGTH)
        // ใช้ 3 bytes ในรูปแบบ hex จะได้ 6 ตัวอักษรตาม OTP_LENGTH
        const otp = crypto.randomBytes(3).toString("hex").toUpperCase(); 
        const otpCreatedAt = new Date();

        await connection.execute("UPDATE Users SET OTP = ?, OTPCreatedAt = ? WHERE UserID = ?", [
            otp,
            otpCreatedAt,
            user.UserID,
        ]);
        
        // 7. ส่งอีเมล (ใช้ OTP_EXPIRY_MINUTES)
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.Email,
            subject: "รหัส OTP สำหรับการรีเซ็ตรหัสผ่าน",
            html: `<p>รหัส OTP ของคุณคือ: <strong>${otp}</strong></p><p>รหัสนี้จะหมดอายุใน ${OTP_EXPIRY_MINUTES} นาที</p>`,
        };

        await transporter.sendMail(mailOptions);

        // 8. ตอบกลับสำเร็จ (Success Response)
        return res.json({
            status: "success",
            message: "OTP has been sent to your registered email.",
        });
    } catch (error) {
        console.error("Forgot password error:", error.message);
        return res.status(500).json({
            status: "error",
            message: "Failed to process the password reset request.",
            error: error.message,
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


app.post("/verify-otp", async (req, res) => {
    let connection;
    try {
        let { username, otp } = req.body;

        // 1. Input Sanitization
        username = username ? username.trim() : null;
        otp = otp ? otp.trim() : null;

        // 2. Validation
        if (!username || !otp) {
            return res.status(400).json({ status: "error", message: "Username and OTP are required." });
        }
        if (otp.length !== OTP_LENGTH) {
            return res.status(400).json({ status: "error", message: `OTP must be exactly ${OTP_LENGTH} characters.` });
        }
        // (สมมติว่ามีการใช้ USERNAME_MAX_LENGTH ใน Global Scope)

        connection = await pool.getConnection();

        // 3. ค้นหา User และ OTP
        const [rows] = await connection.execute(
            "SELECT UserID, OTPCreatedAt FROM Users WHERE Username = ? AND OTP = ? AND IsActive = 1",
            [username, otp]
        );

        const user = rows[0];

        // 4. OTP/User Not Found Validation
        if (!user) {
            // การตอบกลับทั่วไปเพื่อป้องกันการคาดเดา Username
            return res.status(401).json({ status: "error", message: "รหัส OTP ไม่ถูกต้อง" });
        }

        // 5. OTP Expiry Validation (แก้ไขปัญหา Timezone)
        const now = new Date();
        const dbTime = user.OTPCreatedAt;
        const otpCreatedAt = new Date(`${dbTime}Z`); // บังคับเป็น UTC
        
        const diffInMinutes = (now.getTime() - otpCreatedAt.getTime()) / (1000 * 60);

        if (diffInMinutes > OTP_EXPIRY_MINUTES) {
            // CRITICAL: ถ้าหมดอายุ ต้องล้าง OTP ทิ้งทันที (เพื่อป้องกันการใช้รหัสเก่าซ้ำ)
            await connection.execute("UPDATE Users SET OTP = NULL, OTPCreatedAt = NULL WHERE UserID = ?", [user.UserID]);
            return res.status(401).json({ status: "error", message: "รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่อีกครั้ง" });
        }

        // 6. OTP ถูกต้อง: สร้าง Reset Token (JWT ที่มีอายุสั้น)
        // Token นี้อนุญาตให้ผู้ใช้เข้าสู่ขั้นตอนการรีเซ็ตรหัสผ่านครั้งสุดท้าย
        const resetToken = jwt.sign({ userId: user.UserID, reset: true }, JWT_SECRET, {
            expiresIn: "5m", // Reset token มีอายุเพียง 5 นาที
        });
        
        // ไม่ล้าง OTP จนกว่าจะมีการใช้งานจริงในขั้นตอนสุดท้าย (เพื่อให้ผู้ใช้มีเวลาใช้ Reset Token)

        return res.json({
            status: "success",
            message: "OTP verified successfully. Use the provided token to set a new password.",
            resetToken: resetToken,
            userId: user.UserID // ส่ง ID กลับไปเพื่อช่วยในการจัดการฝั่ง Client
        });
    } catch (error) {
        console.error("OTP verification error:", error);
        return res.status(500).json({
            status: "error",
            message: "Failed to verify OTP due to a server error.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// --- NEW: 2/2 ขั้นตอน: รีเซ็ตรหัสผ่านสุดท้าย (ต้องใช้ Reset Token) ---
app.post("/reset-password-final", async (req, res) => {
    let connection;
    try {
        let { newPassword, resetToken } = req.body;

        // 1. Input Sanitization
        newPassword = newPassword ? newPassword.trim() : null;
        resetToken = resetToken ? resetToken.trim() : null;

        if (!newPassword || !resetToken) {
            return res.status(400).json({ status: "error", message: "New password and reset token are required." });
        }

        // 2. ตรวจสอบ Reset Token และดึง UserID
        let decoded;
        try {
            decoded = jwt.verify(resetToken, JWT_SECRET);
            if (!decoded.reset || !decoded.userId) {
                return res.status(403).json({ status: "error", message: "Invalid token purpose." });
            }
        } catch (err) {
            return res.status(403).json({ status: "error", message: "Invalid or expired reset token. Please restart the forgot password process." });
        }
        
        const userId = decoded.userId;

        // 3. Password Strength Validation 
        // (สมมติว่ามีการใช้ validatePassword ใน Global Scope)
        const passwordError = validatePassword(newPassword); 
        if (passwordError) {
            return res.status(400).json({ status: "error", message: passwordError });
        }

        connection = await pool.getConnection();

        // 4. ตรวจสอบ Password Reuse Prevention (เทียบกับรหัสผ่านปัจจุบัน)
        const [userRow] = await connection.execute("SELECT PasswordHash FROM Users WHERE UserID = ? AND IsActive = 1", [userId]);
        if (userRow.length === 0) {
            return res.status(404).json({ status: "error", message: "User not found or is inactive." });
        }
        
        const isSamePassword = await bcrypt.compare(newPassword, userRow[0].PasswordHash);
        if (isSamePassword) {
            return res.status(400).json({ status: "error", message: "New password must be different from the current password." });
        }
        
        // 5. Hash รหัสผ่านใหม่
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

        // 6. อัปเดตรหัสผ่านและ ล้าง OTP/OTPCreatedAt (CRITICAL: ล้าง OTP เมื่อใช้งานสำเร็จ)
        await connection.execute(
            "UPDATE Users SET PasswordHash = ?, OTP = NULL, OTPCreatedAt = NULL WHERE UserID = ?",
            [hashedPassword, userId]
        );

        return res.json({
            status: "success",
            message: "Password has been reset successfully. You can now log in with your new password.",
        });
    } catch (error) {
        console.error("Final password reset error:", error);
        return res.status(500).json({
            status: "error",
            message: "Failed to reset password due to a server error.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

/**
 * @route GET /products
 * @desc Fetches all products with calculated total inventory cost, value, and estimated profit.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get("/products", authenticateToken, checkRole(["Admin"]), async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.execute(`
      SELECT
        p.ProductID,
        p.ProductName,
        p.Description,
        p.CategoryID,
        c.CategoryName,
        -- Total Inventory Cost
        SUM(pvi.QuantityOnHand * pv.CostPrice) AS TotalInventoryCost,
        -- Total Inventory Value
        SUM(pvi.QuantityOnHand * pv.SalePrice) AS TotalInventoryValue,
        -- Estimated Profit
        SUM(pvi.QuantityOnHand * (pv.SalePrice - pv.CostPrice)) AS EstimatedProfit
      FROM Products p
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN ProductVariants pv ON p.ProductID = pv.ProductID
      LEFT JOIN Inventory pvi ON pv.VariantID = pvi.VariantID
      GROUP BY p.ProductID, p.ProductName, p.Description, p.CategoryID, c.CategoryName
      ORDER BY p.ProductID
    `);

    return res.json({ status: "success", data: rows });
  } catch (error) {
    console.error("Error fetching all products with profit:", error);
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch products.",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

/**
 * @route GET /products/:id
 * @desc Fetches a single product by ID.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get("/products/:id", authenticateToken, checkRole(["Admin"]), async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    connection = await pool.getConnection();
    const [rows] = await connection.execute(`SELECT * FROM Products WHERE ProductID = ?`, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ status: "error", message: "Product not found." });
    }

    return res.json({ status: "success", data: rows[0] });
  } catch (error) {
    console.error(`Error fetching product with ID ${id}:`, error);
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch product.",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

//คลังสินค้า รวมทั้งมีและซ่อนสินค้า
/**
 * @route GET /api/products/variants
 * @desc Fetches product variants with filtering and search capabilities.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get("/api/products/variants", authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const { categoryId, searchQuery } = req.query;
    let query = `
      SELECT
        p.ProductName,
        c.CategoryName,
        pv.SKU,
        pv.SalePrice,
        pv.CostPrice,
        inv.QuantityOnHand,
        pv.IsActive AS VariantIsActive,
        p.ProductID,
        pv.VariantID
      FROM ProductVariants pv
      JOIN Products p ON pv.ProductID = p.ProductID
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN inventory inv ON pv.VariantID = inv.VariantID
      WHERE 1
    `;
    const queryParams = [];

    if (categoryId && categoryId !== "0") {
      query += ` AND p.CategoryID = ?`;
      queryParams.push(categoryId);
    }

    if (searchQuery) {
      const searchPattern = `%${searchQuery}%`;
      query += ` AND (
        p.ProductName LIKE ? OR
        pv.SKU LIKE ? OR
        c.CategoryName LIKE ?
      )`;
      queryParams.push(searchPattern, searchPattern, searchPattern);
    }

    query += ` ORDER BY pv.VariantID`;

    const [rows] = await connection.execute(query, queryParams);

    const productsWithStatusAndProfit = rows.map((product) => {
      let statusText = "";
      if (product.VariantIsActive === 0) {
        statusText = "สินค้าถูกซ่อน";
      } else if (product.QuantityOnHand === 0) {
        statusText = "สินค้าหมด";
      } else {
        statusText = "มีสินค้า";
      }

      const profit = (product.SalePrice || 0) - (product.CostPrice || 0);

      return {
        ...product,
        Status: statusText,
        Profit: profit,
      };
    });

    return res.json({ status: "success", data: productsWithStatusAndProfit });
  } catch (error) {
    console.error("Error fetching all product variants:", error);
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch product variants.",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

/**
 * @route GET /api/products/variants/:variantId
 * @desc Fetches a single product variant and all its related details for the update page.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get("/api/products/variants/:variantId", authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
  let connection;
  try {
    const { variantId } = req.params;

    if (!variantId) {
      return res.status(400).json({ status: "error", message: "Variant ID is required." });
    }

    connection = await pool.getConnection();
    const [rows] = await connection.execute(
      `
      SELECT
        pv.VariantID,
        pv.ProductID,
        p.ProductName,
        p.Description,
        p.IsActive AS ProductIsActive,
        p.SupplierID,
        s.SupplierName,
        p.CategoryID,
        c.CategoryName,
        pv.SKU,
        pv.Color,
        pv.Size,
        pv.Material,
        pv.CostPrice,
        pv.SalePrice,
        pv.ReorderPoint,
        pv.UnitOfMeasure,
        pv.IsActive AS VariantIsActive,
        inv.QuantityOnHand,
        inv.LocationID,
        l.LocationName,
        inv.LastUpdated AS InventoryLastUpdated
      FROM ProductVariants pv
      JOIN Products p ON pv.ProductID = p.ProductID
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN Suppliers s ON p.SupplierID = s.SupplierID
      LEFT JOIN inventory inv ON pv.VariantID = inv.VariantID
      LEFT JOIN Locations l ON inv.LocationID = l.LocationID
      WHERE pv.VariantID = ?
    `,
      [variantId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: "error", message: "Product variant not found." });
    }
    return res.json({ status: "success", data: rows[0] });
  } catch (error) {
    console.error(`Error fetching product variant with ID ${req.params.variantId}:`, error);
    return res.status(500).json({
      status: "error",
      message: "Failed to fetch product variant.",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// เรียกดูสินค้าที่ถูกปิดใช้งาน
/**
 * @route GET /api/products/deactivated
 * @desc Retrieves all deactivated product variants and their details.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get("/api/products/deactivated", authenticateToken, checkRole(["Admin"]), async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const [rows] = await connection.execute(
      `SELECT
          pv.VariantID,
          pv.SKU,
          p.ProductID,
          p.ProductName,
          p.Description AS ProductDescription,
          c.CategoryName,
          s.SupplierName,
          pv.Color,
          pv.Size,
          pv.Material,
          pv.CostPrice,
          pv.SalePrice,
          pv.ReorderPoint,
          pv.UnitOfMeasure,
          i.QuantityOnHand,
          l.LocationName
      FROM ProductVariants pv
      INNER JOIN Products p ON pv.ProductID = p.ProductID
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN Suppliers s ON p.SupplierID = s.SupplierID
      LEFT JOIN Inventory i ON pv.VariantID = i.VariantID
      LEFT JOIN Locations l ON i.LocationID = l.LocationID
      WHERE pv.IsActive = 0`
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: "not found",
        message: "No deactivated products found.",
      });
    }

    return res.status(200).json({
      status: "success",
      data: rows,
    });
  } catch (error) {
    console.error("Error fetching deactivated products:", error);
    return res.status(500).json({
      status: "error",
      message: "Failed to retrieve deactivated products.",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// ดึงใบรับสินค้า
app.get('/api/grn', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const [rows] = await connection.execute(`
            SELECT
                po.PurchaseOrderID AS GRNID,
                po.OrderDate AS ReceiptDate,
                po.Status,
                po.TotalAmount,
                s.SupplierName,
                u.Username AS ReceiverName
            FROM PurchaseOrders po
            JOIN Suppliers s ON po.SupplierID = s.SupplierID
            LEFT JOIN Users u ON po.UserID = u.UserID
            ORDER BY po.OrderDate DESC
        `);

        // Map over the results to format the GRNID for each row
        const formattedRows = rows.map(row => {
            const grnId = `GRN-${String(row.GRNID).padStart(5, '0')}`;
            return {
                ...row,
                GRNID: grnId
            };
        });

        return res.json({ status: 'success', data: formattedRows });
    } catch (error) {
        console.error('Error fetching goods receipts:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch goods receipts.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// --- เส้นทางใหม่สำหรับค้นหา GRN ตามวันที่ ---
app.get('/api/grn/bydate', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { searchDate } = req.query;

        if (!searchDate) {
            return res.status(400).json({ status: 'error', message: 'Please provide a searchDate in the query parameters.' });
        }

        connection = await pool.getConnection();
        const [rows] = await connection.execute(
            `
            SELECT
                po.PurchaseOrderID AS GRNID,
                po.OrderDate AS ReceiptDate,
                po.Status,
                po.TotalAmount,
                s.SupplierName,
                u.Username AS ReceiverName
            FROM PurchaseOrders po
            JOIN Suppliers s ON po.SupplierID = s.SupplierID
            LEFT JOIN Users u ON po.UserID = u.UserID
            WHERE DATE(po.OrderDate) = ?
            ORDER BY po.OrderDate DESC
            `,
            [searchDate] // ใช้ prepared statement เพื่อป้องกัน SQL Injection
        );

        // Map over the results to format the GRNID for each row
        const formattedRows = rows.map(row => {
            const grnId = `GRN-${String(row.GRNID).padStart(5, '0')}`;
            return {
                ...row,
                GRNID: grnId
            };
        });

        return res.json({ status: 'success', data: formattedRows });
    } catch (error) {
        console.error('Error fetching goods receipts by date:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch goods receipts.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route GET /api/grn/:grnId
 * @desc Fetches a single Goods Received Note (GRN) details by its ID.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get('/api/grn/:grnId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { grnId } = req.params;
        if (!grnId) {
            return res.status(400).json({ status: 'error', message: 'GRN ID is required.' });
        }

        connection = await pool.getConnection();

        // Fetch main GRN details (using PurchaseOrders as the source)
        const [grnRows] = await connection.execute(
            `SELECT
                po.PurchaseOrderID,
                po.OrderDate AS ReceiptDate,
                po.Status,
                po.TotalAmount,
                s.SupplierName,
                s.PhoneNumber,
                s.Email,
                u.Username AS ReceiverName
            FROM
                PurchaseOrders po
            JOIN
                Suppliers s ON po.SupplierID = s.SupplierID
            LEFT JOIN
                Users u ON po.UserID = u.UserID
            WHERE po.PurchaseOrderID = ?`,
            [grnId]
        );

        if (grnRows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'GRN not found.' });
        }

        const grnDetails = grnRows[0];

        // Fetch all items related to this GRN (from PurchaseOrderItems)
        const [itemRows] = await connection.execute(
            `SELECT
                poi.PurchaseOrderItemID,
                poi.VariantID,
                pv.SKU,
                p.ProductName,
                poi.QuantityOrdered,
                poi.UnitPrice,
                poi.ReceivedQuantity,
                poi.DiscountPerUnit,
                poi.DiscountPerItem
            FROM
                PurchaseOrderItems AS poi
            JOIN
                ProductVariants AS pv ON poi.VariantID = pv.VariantID
            JOIN
                Products AS p ON pv.ProductID = p.ProductID
            WHERE poi.PurchaseOrderID = ?`,
            [grnId]
        );

        // This is the only line of code that was changed.
        // We are formatting the PurchaseOrderID to be `GRN-0000X`.
        const formattedGrnId = `GRN-${String(grnDetails.PurchaseOrderID).padStart(5, '0')}`;

        // Add the list of received items and the formatted ID to the main GRN details object.
        const responseData = {
            grnId: formattedGrnId,
            ...grnDetails,
            Items: itemRows
        };

        // Remove the original PurchaseOrderID to avoid redundancy.
        delete responseData.PurchaseOrderID;
        
        return res.json({ status: 'success', data: responseData });
    } catch (error) {
        console.error('Error fetching GRN details:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch GRN details.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

/**
 * @route GET /api/sales-orders
 * @desc Fetches a list of all Sales Orders with a custom document ID format (e.g., SO-12345).
 * @access PROTECTED (Requires 'Admin' role)
 */

app.get('/api/sales-orders', authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
    let connection;
    
    try {
        connection = await pool.getConnection();

        // Fetch sales orders with an alias for the Sales Order ID
        const [salesOrders] = await connection.execute(
            `SELECT
                so.SaleOrderID AS SalesRefID,
                so.OrderDate,
                so.Status,
                so.TotalAmount,
                c.CustomerName,
                l.LocationName,
                u.Username AS Salesperson
            FROM
                SalesOrders so
            LEFT JOIN Customers c ON so.CustomerID = c.CustomerID
            LEFT JOIN Users u ON so.UserID = u.UserID
            LEFT JOIN Locations l ON u.LocationID = l.LocationID
            ORDER BY so.OrderDate DESC`
        );

        // Map the results to format the SalesRefID
        const formattedSalesOrders = salesOrders.map(order => {
            return {
                ...order,
                // Format the SalesRefID with a "SO-" prefix
                SalesRefID: `SO-${order.SalesRefID.toString().padStart(5, '0')}`
            };
        });
        
        return res.json({ status: 'success', data: formattedSalesOrders });

    } catch (error) {
        console.error('Error fetching sales order list:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch sales order list.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route GET /api/sales-orders/bydate
 * @desc Fetches a list of all Sales Orders for a specific date with a custom document ID format (e.g., SO-12345).
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get('/api/sales-orders/bydate', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { searchDate } = req.query;

        if (!searchDate) {
            return res.status(400).json({ status: 'error', message: 'Please provide a searchDate in the query parameters.' });
        }

        connection = await pool.getConnection();

        const [rows] = await connection.execute(
            `SELECT
                so.SaleOrderID AS SalesRefID,
                so.OrderDate,
                so.Status,
                so.TotalAmount,
                c.CustomerName,
                u.Username AS Salesperson
            FROM
                SalesOrders so
            LEFT JOIN Customers c ON so.CustomerID = c.CustomerID
            LEFT JOIN Users u ON so.UserID = u.UserID
            WHERE DATE(so.OrderDate) = ?
            ORDER BY so.OrderDate DESC`,
            [searchDate]
        );

        // Map over the results to format the SalesRefID for each row
        const formattedRows = rows.map(row => {
            const formattedID = `SO-${String(row.SalesRefID).padStart(5, '0')}`;
            return {
                ...row,
                SalesRefID: formattedID
            };
        });

        return res.json({ status: 'success', data: formattedRows });

    } catch (error) {
        console.error('Error fetching sales orders by date:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch sales orders.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route GET /api/sales-order/:orderId
 * @desc Fetches a single Sales Order (Payment Document) by its ID with all associated items.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get('/api/sales-order/:orderId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { orderId } = req.params;
        if (!orderId) {
            return res.status(400).json({ status: 'error', message: 'Order ID is required.' });
        }

        connection = await pool.getConnection();

        // 1. Fetch the SalesOrder header details
        const [orderRows] = await connection.execute(
            `SELECT
                so.SaleOrderID AS SalesRefID,
                so.OrderDate,
                so.Status,
                so.TotalAmount,
                c.CustomerName,
                l.LocationName,
                u.Username AS Salesperson
            FROM
                SalesOrders so
            LEFT JOIN Customers c ON so.CustomerID = c.CustomerID
            LEFT JOIN Users u ON so.UserID = u.UserID
            LEFT JOIN Locations l ON u.LocationID = l.LocationID
            WHERE so.SaleOrderID = ?`,
            [orderId]
        );

        if (orderRows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Sales order not found.' });
        }
        
        const orderDetails = orderRows[0];

        // 2. Fetch all items related to this Sales Order
        const [itemRows] = await connection.execute(
            `SELECT
                soi.SalesOrderItemID,
                soi.VariantID,
                soi.QuantitySold,
                soi.UnitPrice,
                soi.DiscountPerUnit,
                soi.DiscountPerItem,
                pv.SKU,
                p.ProductName
            FROM
                SalesOrderItems soi
            JOIN ProductVariants pv ON soi.VariantID = pv.VariantID
            JOIN Products p ON pv.ProductID = p.ProductID
            WHERE soi.SaleOrderID = ?`,
            [orderId]
        );

        // 3. Combine header and items into a single response object
        const responseData = {
            order: {
                // Format the SalesRefID with a "SO-" prefix
                SalesRefID: `SO-${orderDetails.SalesRefID.toString().padStart(5, '0')}`,
                OrderDate: orderDetails.OrderDate,
                Status: orderDetails.Status,
                TotalAmount: orderDetails.TotalAmount,
                CustomerName: orderDetails.CustomerName,
                Salesperson: orderDetails.Salesperson,
            },
            items: itemRows
        };
        
        return res.json({ status: 'success', data: responseData });

    } catch (error) {
        console.error('Error fetching sales order details:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to fetch sales order details.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route GET /api/locations
 * @desc Retrieves a list of all locations (ID and name) for dropdown menus.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get('/api/locations', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        // Get a connection from the pool.
        connection = await pool.getConnection();

        // Execute the query to fetch all locations.
        const [rows] = await connection.execute(
            `SELECT LocationID, LocationName FROM Locations ORDER BY LocationName`
        );

        // Send a success response with the list of locations.
        return res.json({ status: 'success', data: rows });
    } catch (error) {
        // Log the error and send a 500 Internal Server Error response.
        console.error('Error fetching all locations:', error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch locations.', 
            error: error.message 
        });
    } finally {
        // Release the connection back to the pool.
        if (connection) {
            connection.release();
        }
    }
});

/**
 * @route GET /api/categories
 * @desc Retrieves a list of product categories.
 * @access PUBLIC
 */
app.get('/api/categories', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection; // Variable to hold the database connection.

    try {
        // --- Database Connection ---
        // เปลี่ยนจาก `getConnection()` เป็น `pool.getConnection()`
        connection = await pool.getConnection(); 

        // --- Data Retrieval from Database ---
        // Retrieve CategoryID and CategoryName from the Categories table.
        const [rows] = await connection.execute(`SELECT CategoryID, CategoryName FROM Categories ORDER BY CategoryName`);
        
        // Add "สินค้าทั้งหมด" (All Products) as the first option for the UI.
        const categoriesData = [{ CategoryID: 0, CategoryName: 'สินค้าทั้งหมด' }, ...rows];

        // Send the data back as a JSON response using res.json().
        return res.json({ status: 'success', data: categoriesData });

    } catch (error) {
        // Catch any errors, such as a failed database connection or an incorrect SQL query.
        console.error('Error fetching categories:', error);
        // Send an error message back with an HTTP status of 500 (Internal Server Error).
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch categories.', 
            error: error.message 
        });
    } finally {
        // --- Release the Database Connection ---
        // It is crucial to release the connection every time you are done with it to prevent resource leaks.
        if (connection) {
            connection.release();
        }
    }
});

/**
 * @route GET /api/suppliers
 * @desc Fetches a list of all suppliers, including their contact information.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.get('/api/suppliers', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        // Get a connection from the pool.
        connection = await pool.getConnection();

        // Execute the query to fetch all suppliers with their email and phone number.
        const [rows] = await connection.execute(`SELECT SupplierID, SupplierName, Email, PhoneNumber FROM Suppliers ORDER BY SupplierName`);
        
        // Send a success response with the list of suppliers.
        return res.json({ status: 'success', data: rows });
    } catch (error) {
        // Log the error and send a 500 Internal Server Error response.
        console.error('Error fetching all suppliers:', error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch suppliers.', 
            error: error.message 
        });
    } finally {
        // Release the connection back to the pool.
        if (connection) {
            connection.release();
        }
    }
});




/**
 * @route POST /products
 * @desc Creates a new product, its variants, and inventory.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.post("/products", authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const {
            productName,
            quantityOnHand,
            categoryName,
            color,
            size,
            material,
            costPrice,
            salePrice,
            reorderPoint,
            unitOfMeasure,
            description,
            supplierName,
            inputSku, // ใช้ชื่อ inputSku เพื่อหลีกเลี่ยงการชนกับตัวแปรในโค้ด
            locationName,
        } = req.body;

        // --- 1. Comprehensive Input Validation (Validation ที่ถูกเพิ่ม) ---

        // 1.1 Mandatory Field Check
        if (!productName || quantityOnHand === undefined || costPrice === undefined || salePrice === undefined || !inputSku || !categoryName || !locationName) {
            return res.status(400).json({
                status: "error",
                message: "Missing one or more required fields: productName, quantityOnHand, costPrice, salePrice, inputSku, categoryName, locationName.",
            });
        }
        
        // 1.2 Type and Value Validation
        const numQuantity = parseFloat(quantityOnHand);
        const numCostPrice = parseFloat(costPrice);
        const numSalePrice = parseFloat(salePrice);
        const numReorderPoint = reorderPoint !== undefined ? parseFloat(reorderPoint) : null;

        if (isNaN(numQuantity) || numQuantity < 0 || numQuantity > MAX_QUANTITY || !Number.isInteger(numQuantity)) {
            return res.status(400).json({ status: "error", message: `Quantity must be a positive integer, max ${MAX_QUANTITY}.` });
        }
        if (isNaN(numCostPrice) || numCostPrice <= 0) {
             return res.status(400).json({ status: "error", message: "Cost Price must be a positive number." });
        }
        if (isNaN(numSalePrice) || numSalePrice <= 0 || numSalePrice < numCostPrice) {
            return res.status(400).json({ status: "error", message: "Sale Price must be a positive number and higher than Cost Price." });
        }
        if (numReorderPoint !== null && (isNaN(numReorderPoint) || numReorderPoint < 0 || !Number.isInteger(numReorderPoint))) {
            return res.status(400).json({ status: "error", message: "Reorder Point must be a positive integer or undefined." });
        }
        
        // 1.3 Length and Format Validation (Sanitization)
        if (inputSku.length > SKU_MAX_LENGTH || !/^[a-zA-Z0-9_-]+$/.test(inputSku)) {
            return res.status(400).json({ status: "error", message: `SKU must be alphanumeric and up to ${SKU_MAX_LENGTH} characters.` });
        }
        if (productName.length > PRODUCT_NAME_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Product Name cannot exceed ${PRODUCT_NAME_MAX_LENGTH} characters.` });
        }
        if (description && description.length > DESCRIPTION_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.` });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // --- 2. Handle Supplier (Check and/or create) ---
        let supplierId = null;
        if (supplierName) {
            // เพิ่มการตรวจสอบความยาวของ supplierName
            if (supplierName.length > 100) { 
                 await connection.rollback();
                 return res.status(400).json({ status: "error", message: "Supplier Name cannot exceed 100 characters." });
            }
            
            const [existingSupplier] = await connection.execute(
                `SELECT SupplierID FROM Suppliers WHERE SupplierName = ?`,
                [supplierName]
            );
            if (existingSupplier.length > 0) {
                supplierId = existingSupplier[0].SupplierID;
            } else {
                const [newSupplierResult] = await connection.execute(
                    `INSERT INTO Suppliers (SupplierName) VALUES (?)`,
                    [supplierName]
                );
                supplierId = newSupplierResult.insertId;
            }
        }

        // --- 3. Find CategoryID from CategoryName ---
        // (CategoryName ถูกตรวจสอบว่าต้องมีค่าแล้วในขั้นตอน 1.1)
        const [categoryResult] = await connection.execute(
            `SELECT CategoryID FROM Categories WHERE CategoryName = ?`,
            [categoryName]
        );

        if (categoryResult.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                status: "error",
                message: `Category '${categoryName}' not found.`, // ให้ error ที่เฉพาะเจาะจงขึ้น
            });
        }
        const categoryId = categoryResult[0].CategoryID;

        // --- 4. Find LocationID from locationName ---
        // (locationName ถูกตรวจสอบว่าต้องมีค่าแล้วในขั้นตอน 1.1)
        const [locationResult] = await connection.execute(
            `SELECT LocationID FROM Locations WHERE LocationName = ?`,
            [locationName]
        );

        if (locationResult.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                status: "error",
                message: `Location '${locationName}' not found.`, // ให้ error ที่เฉพาะเจาะจงขึ้น
            });
        }
        const locationId = locationResult[0].LocationID;

        // --- 5. Insert into Products table ---
        const [productResult] = await connection.execute(
            `INSERT INTO Products (
                ProductName,
                Description,
                CategoryID,
                SupplierID,
                IsActive
            ) VALUES (?, ?, ?, ?, ?)`,
            [productName, description, categoryId, supplierId, 1]
        );

        const productId = productResult.insertId;

        // --- 6. Insert into ProductVariants table ---
        // ใช้ค่าที่ผ่านการตรวจสอบแล้ว
        const defaultReorderPoint = 50;
        const finalReorderPoint = numReorderPoint !== null ? numReorderPoint : defaultReorderPoint;

        const [variantResult] = await connection.execute(
            `INSERT INTO ProductVariants (
                ProductID,
                SKU,
                Color,
                Size,
                Material,
                CostPrice,
                SalePrice,
                ReorderPoint,
                UnitOfMeasure,
                IsActive
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
                productId, 
                inputSku, 
                color || null, // ใช้ null แทนค่าว่าง
                size || null, 
                material || null, 
                numCostPrice, 
                numSalePrice, 
                finalReorderPoint, 
                unitOfMeasure || null // ใช้ null แทนค่าว่าง
            ]
        );

        const variantId = variantResult.insertId;

        // --- 7. Insert into Inventory table ---
        await connection.execute(
            `INSERT INTO Inventory (
                VariantID,
                QuantityOnHand,
                LocationID
            ) VALUES (?, ?, ?)`,
            [variantId, numQuantity, locationId]
        );

        await connection.commit();

        return res.status(201).json({
            status: "success",
            message: "Product, variants, and inventory added successfully.",
            data: {
                productId: productId,
                variantId: variantId,
                sku: inputSku,
            },
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        // ตรวจสอบและจัดการ Error ที่เกิดจากข้อจำกัด UNIQUE/FOREIGN KEY หรือความยาว
        if (error.code === 'ER_DUP_ENTRY' && error.sqlMessage.includes('SKU')) {
            return res.status(409).json({
                status: "error",
                message: "SKU already exists. Please use a unique SKU.",
                error: error.message,
            });
        }
        
        console.error("Error adding product and variants:", error);
        return res.status(500).json({
            status: "error",
            message: "Failed to add product and variants due to a server or database error.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



/**
 * @route POST /api/grn
 * @desc Creates a new goods receipt note (GRN).
 * @access PROTECTED (Requires 'Admin' role)
 */
app.post('/api/grn', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        // --- Get the manually selected date from the client, and other required data ---
        const { supplierName, receiptDate, locationName, grnStatus = 'Completed', items } = req.body;

        // --- 1. Detailed Input Validation ---

        // 1.1 Mandatory Field Check
        if (!items || items.length === 0) {
            return res.status(400).json({ status: 'error', message: 'No items provided for goods receipt.' });
        }
        if (!supplierName || !receiptDate || !locationName) {
            return res.status(400).json({ status: 'error', message: 'Supplier Name, Receipt Date, and Location Name are required.' });
        }
        
        // 1.2 Format and Length Validation
        // Basic Date Validation: ตรวจสอบว่าสามารถสร้าง Date Object ที่ถูกต้องได้
        if (isNaN(new Date(receiptDate).getTime())) {
            return res.status(400).json({ status: 'error', message: 'Invalid receipt date format.' });
        }

        // 1.3 Validate Items Array
        let totalAmountCheck = 0; // ใช้สำหรับตรวจสอบเบื้องต้น

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const itemIndex = i + 1;

            if (!item.sku || item.quantity === undefined) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex} is missing SKU or Quantity.` });
            }

            // Type and Value Check
            const numQuantity = parseInt(item.quantity);
            const numUnitPrice = item.unitPrice !== undefined ? parseFloat(item.unitPrice) : null;
            const numDiscountPerUnit = item.discountPerUnit !== undefined ? parseFloat(item.discountPerUnit) : 0;
            const numDiscountPerItem = item.discountPerItem !== undefined ? parseFloat(item.discountPerItem) : 0;

            if (item.sku.length > SKU_MAX_LENGTH) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: SKU cannot exceed ${SKU_MAX_LENGTH} characters.` });
            }
            if (isNaN(numQuantity) || numQuantity <= 0 || numQuantity > MAX_QUANTITY || !Number.isInteger(numQuantity)) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Quantity must be a positive integer, max ${MAX_QUANTITY}.` });
            }
            // MAX_PRICE check removed
            if (numUnitPrice !== null && (isNaN(numUnitPrice) || numUnitPrice <= 0)) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Unit Price must be a positive number.` });
            }
            // MAX_PRICE check removed
            if (isNaN(numDiscountPerUnit) || numDiscountPerUnit < 0) {
                 return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Discount Per Unit must be a positive number or zero.` });
            }
            if (isNaN(numDiscountPerItem) || numDiscountPerItem < 0) {
                 return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Discount Per Item must be a positive number or zero.` });
            }
            
            // Reassign validated/parsed numbers back to the item object for later use in DB transaction
            item.quantity = numQuantity;
            item.unitPrice = numUnitPrice;
            item.discountPerUnit = numDiscountPerUnit;
            item.discountPerItem = numDiscountPerItem;
        }

        // --- 1.4 Validate the User ID from the token ---
        // ********** แก้ไข: ดึง User ID โดยเช็คจากคีย์ที่พบบ่อยทั้งหมด **********
        const receiverUserId = req.user.userId || req.user.id || req.user.UserID; 
        
        if (!receiverUserId) {
            // ไม่ควรเกิดขึ้นหาก authenticateToken ทำงานถูกต้อง
            return res.status(400).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }
        
        // --- Combine the user-selected date with the server's current time and adjust for local time zone ---
        // (ส่วนนี้ยังคงใช้ Logic เดิมในการรวม Date/Time)
        const userSelectedDate = new Date(receiptDate); 
        const serverCurrentTime = new Date(); 
        
        const localOffset = serverCurrentTime.getTimezoneOffset() * 60000;
        const localTime = new Date(serverCurrentTime.getTime() - localOffset);
        
        userSelectedDate.setHours(localTime.getHours());
        userSelectedDate.setMinutes(localTime.getMinutes());
        userSelectedDate.setSeconds(localTime.getSeconds());
        userSelectedDate.setMilliseconds(localTime.getMilliseconds());

        // The final timestamp to be used in the database
        const finalTimestamp = userSelectedDate.toISOString().slice(0, 19).replace('T', ' ');

        console.log('--- Start GRN Request ---');
        console.log('Request Body:', req.body);
        console.log('User ID:', receiverUserId);
        console.log('Final Timestamp:', finalTimestamp);

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // --- 2. Find Supplier ---
        const [existingSupplier] = await connection.execute(
            `SELECT SupplierID FROM Suppliers WHERE SupplierName = ?`,
            [supplierName]
        );
        if (existingSupplier.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: `Supplier '${supplierName}' not found.` });
        }
        const finalSupplierId = existingSupplier[0].SupplierID;

        // --- 3. Find Location ID for all items ---
        const [existingLocation] = await connection.execute(
            `SELECT LocationID FROM Locations WHERE LocationName = ?`,
            [locationName]
        );
        if (existingLocation.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: `Location '${locationName}' not found.` });
        }
        const locationId = existingLocation[0].LocationID;
        
        // --- 4. Create Purchase Order (as GRN) with the combined timestamp ---
        const [poResult] = await connection.execute(
            `INSERT INTO PurchaseOrders (
                SupplierID,
                OrderDate,
                ExpectedDeliveryDate,
                Status,
                TotalAmount,
                UserID
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
                finalSupplierId,
                finalTimestamp, // Use the combined timestamp
                finalTimestamp, // Use the combined timestamp
                grnStatus,
                0, // Initial total amount
                receiverUserId
            ]
        );
        const purchaseOrderId = poResult.insertId;
        let totalAmount = 0;

        console.log(`Purchase Order ID created: ${purchaseOrderId}`);

        // --- 5. Loop through items to save and update inventory ---
        for (const item of items) {
            // Find Product Variant and its Cost Price
            const [variantRows] = await connection.execute(
                `SELECT VariantID, CostPrice FROM ProductVariants WHERE SKU = ?`,
                [item.sku]
            );

            if (variantRows.length === 0) {
                await connection.rollback();
                return res.status(404).json({ status: 'error', message: `Product variant with SKU '${item.sku}' not found.` });
            }
            const { VariantID, CostPrice: currentCostPrice } = variantRows[0];

            // Calculate item subtotal, using validated item.unitPrice if available, otherwise fallback to currentCostPrice
            const itemUnitPrice = item.unitPrice !== null ? item.unitPrice : currentCostPrice;
            totalAmount += (item.quantity * itemUnitPrice) - item.discountPerItem; // item.discountPerUnit ถูกนำไปใช้ใน PurchaseOrderItems แต่ไม่นำมาคำนวณใน TotalAmount ของ PO หลัก

            // Log parameters before the main query to pinpoint undefined values
            console.log(`--- Processing Item with SKU: ${item.sku} ---`);
            const itemParameters = [
                purchaseOrderId,
                VariantID,
                item.quantity,
                itemUnitPrice,
                item.quantity, // ReceivedQuantity = QuantityOrdered สำหรับ GRN
                item.discountPerUnit,
                item.discountPerItem
            ];
            console.log('Parameters for PurchaseOrderItems INSERT:', itemParameters);

            // Insert into PurchaseOrderItems
            await connection.execute(
                `INSERT INTO PurchaseOrderItems (
                    PurchaseOrderID,
                    VariantID,
                    QuantityOrdered,
                    UnitPrice,
                    ReceivedQuantity,
                    DiscountPerUnit,
                    DiscountPerItem
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                itemParameters
            );

            // Update Inventory (or insert if it's a new item)
            const [inventoryRows] = await connection.execute(
                `SELECT InventoryID, QuantityOnHand FROM Inventory WHERE VariantID = ?`,
                [VariantID]
            );
            
            if (inventoryRows.length > 0) {
                await connection.execute(
                    `UPDATE Inventory SET QuantityOnHand = QuantityOnHand + ?, LocationID = ? WHERE VariantID = ?`,
                    [item.quantity, locationId, VariantID]
                );
            } else {
                await connection.execute(
                    `INSERT INTO Inventory (VariantID, QuantityOnHand, LocationID) VALUES (?, ?, ?)`,
                    [VariantID, item.quantity, locationId]
                );
            }

            // Record Transaction
            await connection.execute(
                `INSERT INTO Transactions (
                    VariantID,
                    TransactionType,
                    Quantity,
                    SourceTarget,
                    ReferenceID,
                    UserID,
                    Notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    VariantID,
                    'IN', // Inward transaction
                    item.quantity,
                    'Goods Receipt',
                    purchaseOrderId,
                    receiverUserId,
                    `Received via GRN ${purchaseOrderId}`
                ]
            );
        }

        // --- 6. Update TotalAmount in PurchaseOrder ---
        await connection.execute(
            `UPDATE PurchaseOrders SET TotalAmount = ? WHERE PurchaseOrderID = ?`,
            [totalAmount, purchaseOrderId]
        );

        await connection.commit();

        // --- Corrected part to format the GRN ID ---
        const formattedGrnId = `GRN-${String(purchaseOrderId).padStart(5, '0')}`;
        console.log(`Formatted GRN ID for user: ${formattedGrnId}`);

        return res.status(201).json({
            status: 'success',
            message: 'Goods receipt created successfully and inventory updated.',
            data: { 
                grnId: formattedGrnId, // This is the corrected, human-readable ID
                totalAmount: totalAmount 
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('--- Full Error Details ---');
        console.error('Error creating goods receipt:', error);
        console.error('--------------------------');
        
        // Handle specific JWT errors
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.message.includes('token')) {
            return res.status(401).json({ status: 'error', message: 'Invalid or expired token.' });
        }

        return res.status(500).json({
            status: 'error',
            message: 'Failed to create goods receipt.',
            error: error.message
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// แก้ไขสินค้าที่ซ่อนอยู่ให้กลับมาแสดง
/**
 * @route PUT /api/products/reactivate/:variantId
 * @desc Reactivates a product variant and its parent product if it's deactivated.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put("/api/products/reactivate/:variantId", authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { variantId } = req.params;

        // --- 1. Validation for variantId ---
        const variantIdNum = parseInt(variantId);

        if (!variantId || isNaN(variantIdNum) || variantIdNum <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Invalid Variant ID format. ID must be a positive integer.",
            });
        }
        // --- End Validation ---

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Find the ProductID associated with this VariantID
        // ใช้ variantIdNum ที่ถูก validate แล้ว
        const [variantRows] = await connection.execute(
            `SELECT ProductID FROM ProductVariants WHERE VariantID = ?`,
            [variantIdNum]
        );
        if (variantRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: "error", message: "Product variant not found." });
        }
        const productId = variantRows[0].ProductID;

        // Reactivate the product variant
        // ใช้ variantIdNum ที่ถูก validate แล้ว
        await connection.execute(`UPDATE ProductVariants SET IsActive = ? WHERE VariantID = ?`, [1, variantIdNum]);

        // Reactivate the parent product as well
        await connection.execute(`UPDATE Products SET IsActive = ? WHERE ProductID = ?`, [1, productId]);

        await connection.commit();

        return res.status(200).json({
            status: "success",
            message: "Product variant and its parent product reactivated successfully.",
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error(`Error reactivating product variant with ID ${req.params.variantId}:`, error);
        return res.status(500).json({
            status: "error",
            message: "Failed to reactivate product variant.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



//เส้นในการอัปเดตข้อมูลใบรับ GRN
/**
 * @route PUT /api/grn/:grnId
 * @desc Updates an existing GRN, including its items and stock quantities.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put('/api/grn/:grnId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { grnId } = req.params;
        const { supplierName, receiptDate, locationName, grnStatus, items } = req.body;

        // --- 1. Top-Level Validation (Route and Body) ---

        // 1.1 Route Parameter Validation (grnId)
        const grnIdNum = parseInt(grnId, 10);
        if (isNaN(grnIdNum) || grnIdNum <= 0) {
            return res.status(400).json({ status: 'error', message: 'Invalid GRN ID format. ID must be a positive integer.' });
        }

        // 1.2 Basic Mandatory Body Field Validation
        if (!items || items.length === 0) {
            return res.status(400).json({ status: 'error', message: 'No items provided for goods receipt.' });
        }
        if (!supplierName || !receiptDate || !locationName || !grnStatus) {
            return res.status(400).json({ status: 'error', message: 'Supplier Name, Receipt Date, Location Name, and GRN Status are required.' });
        }
        // Basic Date Validation: ตรวจสอบว่าสามารถสร้าง Date Object ที่ถูกต้องได้
        if (isNaN(new Date(receiptDate).getTime())) {
            return res.status(400).json({ status: 'error', message: 'Invalid receipt date format.' });
        }
        // Basic Status Validation (Optional: เพิ่มการตรวจสอบสถานะที่อนุญาต เช่น ['Completed', 'Pending', 'Cancelled'])
        // if (!['Completed', 'Pending', 'Cancelled'].includes(grnStatus)) {
        //     return res.status(400).json({ status: 'error', message: 'Invalid GRN Status.' });
        // }
        
        // 1.3 User ID Check (Enhanced)
        const receiverUserId = req.user.userId || req.user.id || req.user.UserID; 
        if (!receiverUserId) {
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }

        // 1.4 Items Array Detailed Validation and Parsing
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const itemIndex = i + 1;

            if (!item.sku || item.quantity === undefined) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex} is missing SKU or Quantity.` });
            }

            // Type and Value Parsing/Checking
            const numQuantity = parseInt(item.quantity);
            const numUnitPrice = item.unitPrice !== undefined && item.unitPrice !== null ? parseFloat(item.unitPrice) : null;
            const numDiscountPerItem = item.discountPerItem !== undefined && item.discountPerItem !== null ? parseFloat(item.discountPerItem) : 0;

            if (item.sku.length > SKU_MAX_LENGTH) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: SKU cannot exceed ${SKU_MAX_LENGTH} characters.` });
            }
            if (isNaN(numQuantity) || numQuantity <= 0 || numQuantity > MAX_QUANTITY || !Number.isInteger(numQuantity)) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Quantity must be a positive integer, max ${MAX_QUANTITY}.` });
            }
            // Unit Price is optional for update, but if provided, must be valid
            if (numUnitPrice !== null && (isNaN(numUnitPrice) || numUnitPrice < 0)) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Unit Price must be a non-negative number.` });
            }
            if (isNaN(numDiscountPerItem) || numDiscountPerItem < 0) {
                return res.status(400).json({ status: 'error', message: `Item ${itemIndex}: Discount Per Item must be a non-negative number.` });
            }
            
            // Reassign parsed numbers back to the item object
            item.quantity = numQuantity;
            item.unitPrice = numUnitPrice; // null if not provided, number if provided
            item.discountPerItem = numDiscountPerItem;
        }

        // --- End Validation ---

        // --- Time Zone Handling (as provided in previous code) ---
        const userSelectedDate = new Date(receiptDate);
        const serverCurrentTime = new Date();
        const localOffset = serverCurrentTime.getTimezoneOffset() * 60000;
        const localTime = new Date(serverCurrentTime.getTime() - localOffset);
        
        userSelectedDate.setHours(localTime.getHours());
        userSelectedDate.setMinutes(localTime.getMinutes());
        userSelectedDate.setSeconds(localTime.getSeconds());
        userSelectedDate.setMilliseconds(localTime.getMilliseconds());
        const finalTimestamp = userSelectedDate.toISOString().slice(0, 19).replace('T', ' ');


        // --- Find SupplierID and LocationID from their names ---
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [existingSupplier] = await connection.execute(
            `SELECT SupplierID FROM Suppliers WHERE SupplierName = ?`,
            [supplierName]
        );
        if (existingSupplier.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: `Supplier '${supplierName}' not found.` });
        }
        const finalSupplierId = existingSupplier[0].SupplierID;

        const [existingLocation] = await connection.execute(
            `SELECT LocationID FROM Locations WHERE LocationName = ?`,
            [locationName]
        );
        if (existingLocation.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: `Location '${locationName}' not found.` });
        }
        const locationId = existingLocation[0].LocationID;

        // 1. Fetch the current GRN and its items to compare with new data
        const [existingGrn] = await connection.execute(
            `SELECT Status, TotalAmount FROM PurchaseOrders WHERE PurchaseOrderID = ?`,
            [grnIdNum] // ใช้ grnIdNum
        );
        if (existingGrn.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'GRN not found.' });
        }

        const [existingItems] = await connection.execute(
            `SELECT VariantID, ReceivedQuantity, UnitPrice FROM PurchaseOrderItems WHERE PurchaseOrderID = ?`,
            [grnIdNum] // ใช้ grnIdNum
        );
        const existingItemsMap = new Map();
        // Map: VariantID -> { quantity: ReceivedQuantity, unitPrice: UnitPrice }
        existingItems.forEach(item => existingItemsMap.set(item.VariantID, { quantity: item.ReceivedQuantity, unitPrice: item.UnitPrice }));

        // --- IMPORTANT: Delete existing Transactions for this GRN to prevent duplicates on update ---
        await connection.execute(
            `DELETE FROM Transactions WHERE ReferenceID = ? AND SourceTarget = 'Goods Receipt'`,
            [grnIdNum] // ใช้ grnIdNum
        );

        // 2. Loop through new items to adjust stock and update GRN items
        let totalAmount = 0;
        const newVariantIds = new Set(); // Keep track of variants in the new items list

        for (const newItem of items) {
            const [variantRows] = await connection.execute(
                `SELECT VariantID, CostPrice FROM ProductVariants WHERE SKU = ?`,
                [newItem.sku]
            );

            if (variantRows.length === 0) {
                await connection.rollback();
                return res.status(404).json({ status: 'error', message: `Product variant with SKU '${newItem.sku}' not found.` });
            }
            const VariantID = variantRows[0].VariantID;
            newVariantIds.add(VariantID);
            
            const ReceivedQuantity = newItem.quantity; // ใช้ค่าที่ถูก validate แล้ว
            const DiscountPerItem = newItem.discountPerItem; // ใช้ค่าที่ถูก validate แล้ว

            let UnitPrice;
            const existingData = existingItemsMap.get(VariantID);

            // Determine the UnitPrice to use for calculation and update
            if (newItem.unitPrice !== null) {
                // If the user provided a new unitPrice (even if it's 0), use it
                UnitPrice = newItem.unitPrice; 
            } else if (existingData) {
                // If not provided, use the price from the existing GRN item
                UnitPrice = existingData.unitPrice; 
            } else {
                // If it's a completely new item and price is null, default to 0 (or a safe value)
                UnitPrice = variantRows[0].CostPrice || 0; // Fallback to current CostPrice if UnitPrice is missing for a new item
            }

            // Calculate total amount
            totalAmount += (ReceivedQuantity * UnitPrice) - DiscountPerItem;

            let quantityChange = ReceivedQuantity; // Default: quantity change equals the new quantity (if item is brand new)
            let isNewItem = true;

            if (existingData) {
                // Item existed in old GRN: calculate the change needed for inventory
                const oldQuantity = existingData.quantity;
                quantityChange = ReceivedQuantity - oldQuantity;
                isNewItem = false;
                existingItemsMap.delete(VariantID); // Mark as processed
            }

            // --- Inventory Adjustment ---
            // If quantityChange is positive, stock increases. If negative, stock decreases.
            if (quantityChange !== 0) {
                const [inventoryRows] = await connection.execute(
                    `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                    [VariantID, locationId]
                );
                
                const currentStock = inventoryRows[0]?.QuantityOnHand || 0;

                if (currentStock + quantityChange < 0) {
                    await connection.rollback();
                    return res.status(400).json({ status: 'error', message: `Cannot reduce stock for variant ${VariantID} by ${Math.abs(quantityChange)}. Insufficient stock.` });
                }

                // Update Inventory
                await connection.execute(
                    `UPDATE Inventory SET QuantityOnHand = QuantityOnHand + ?, LocationID = ? WHERE VariantID = ?`,
                    [quantityChange, locationId, VariantID]
                );
            }

            // --- PurchaseOrderItems Update/Insert ---
            if (!isNewItem) {
                await connection.execute(
                    `UPDATE PurchaseOrderItems SET ReceivedQuantity = ?, UnitPrice = ?, DiscountPerItem = ? WHERE PurchaseOrderID = ? AND VariantID = ?`,
                    [ReceivedQuantity, UnitPrice, DiscountPerItem, grnIdNum, VariantID] // ใช้ grnIdNum
                );
            } else {
                // Insert as a new item in the PO
                await connection.execute(
                    `INSERT INTO PurchaseOrderItems (PurchaseOrderID, VariantID, QuantityOrdered, ReceivedQuantity, UnitPrice, DiscountPerItem) VALUES (?, ?, ?, ?, ?, ?)`,
                    [grnIdNum, VariantID, ReceivedQuantity, ReceivedQuantity, UnitPrice, DiscountPerItem] // ใช้ grnIdNum
                );
            }

            // --- Transaction Record (Record the net change or the new total) ---
            // NOTE: For simplicity in an update, we record the NEW received quantity in the transaction log, 
            // relying on the previous DELETE operation to clear old logs.
            await connection.execute(
                `INSERT INTO Transactions (
                    VariantID, TransactionType, Quantity, SourceTarget, ReferenceID, UserID, Notes, TransactionDate
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    VariantID,
                    'IN', // Inward transaction
                    ReceivedQuantity, // Record the final received quantity
                    'Goods Receipt',
                    grnIdNum, // ใช้ grnIdNum
                    receiverUserId,
                    `Updated via GRN ${grnIdNum}`,
                    finalTimestamp // ใช้ finalTimestamp
                ]
            );
        }

        // 3. Remove any items that were deleted from the new list (remaining items in existingItemsMap)
        for (const [VariantID, existingData] of existingItemsMap) {
            const QuantityToRemove = existingData.quantity;

            // Check stock before removing
            const [inventoryRows] = await connection.execute(
                `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                [VariantID, locationId]
            );

            const currentQuantity = inventoryRows[0]?.QuantityOnHand || 0;
            if (currentQuantity < QuantityToRemove) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Cannot remove ${QuantityToRemove} units of variant ${VariantID}. Insufficient stock.` });
            }

            // Decrease Inventory
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand - ? WHERE VariantID = ? AND LocationID = ?`,
                [QuantityToRemove, VariantID, locationId]
            );

            // Delete the item from PurchaseOrderItems
            await connection.execute(
                `DELETE FROM PurchaseOrderItems WHERE PurchaseOrderID = ? AND VariantID = ?`,
                [grnIdNum, VariantID] // ใช้ grnIdNum
            );
        }

        // 4. Update the main GRN record.
        await connection.execute(
            `UPDATE PurchaseOrders SET SupplierID = ?, UserID = ?, Status = ?, TotalAmount = ?, OrderDate = ? WHERE PurchaseOrderID = ?`,
            [finalSupplierId, receiverUserId, grnStatus, totalAmount, finalTimestamp, grnIdNum] // ใช้ grnIdNum
        );

        await connection.commit();
        
        const formattedGrnId = `GRN-${String(grnIdNum).padStart(5, '0')}`;
        return res.json({ status: 'success', message: 'GRN updated successfully.', grnId: formattedGrnId, totalAmount: totalAmount });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error updating GRN:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to update GRN.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


//ใช้เส้นแทนเส้นทางนี้ในการลบใบรับ GRN
/**
 * @route PUT /api/grn/:grnId/cancel
 * @desc Cancels a GRN and reverts stock.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put('/api/grn/:grnId/cancel', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { grnId } = req.params;

        // --- 1. Validation for grnId (Route Parameter) ---
        const grnIdNum = parseInt(grnId, 10);
        
        if (!grnId || isNaN(grnIdNum) || grnIdNum <= 0) {
            return res.status(400).json({ status: 'error', message: 'Invalid GRN ID format. ID must be a positive integer.' });
        }
        // --- End Validation ---

        // --- 2. User ID Check ---
        const receiverUserId = req.user.userId || req.user.id || req.user.UserID; 
        if (!receiverUserId) {
            console.error('User ID is missing from the JWT payload.');
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token.' });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 3. Fetch GRN status and check if it's already cancelled
        const [grnInfo] = await connection.execute(
            `SELECT Status FROM PurchaseOrders WHERE PurchaseOrderID = ?`,
            [grnIdNum] // ใช้ grnIdNum
        );
        if (grnInfo.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'GRN not found.' });
        }
        if (grnInfo[0].Status === 'Cancelled') {
            await connection.rollback();
            return res.status(400).json({ status: 'error', message: 'GRN is already cancelled.' });
        }
        
        // 4. Fetch all items from the GRN
        // NOTE: การ JOIN กับ Inventory เพื่อดึง LocationID อาจไม่ถูกต้อง 
        // เพราะสินค้าอาจถูกย้ายไปแล้ว ควรดึง LocationID จาก Inventory ณ ปัจจุบัน หรือใช้ Location ที่บันทึกไว้ ณ เวลาทำ GRN
        // แต่ในโค้ดนี้จะใช้ LocationID ที่ JOIN มาจาก Inventory ณ ปัจจุบันตามโค้ดเดิม
        const [items] = await connection.execute(
            `SELECT poi.VariantID, poi.ReceivedQuantity, i.LocationID
             FROM PurchaseOrderItems AS poi
             JOIN Inventory AS i ON poi.VariantID = i.VariantID
             WHERE poi.PurchaseOrderID = ?`,
            [grnIdNum] // ใช้ grnIdNum
        );

        // Check if there are any items in the GRN
        if (items.length === 0) {
            // ไม่ Rollback เพราะถือว่า GRN ไม่มีรายการให้ยกเลิก แต่ยังสามารถเปลี่ยนสถานะได้
            // แต่เพื่อความปลอดภัยในการทำ Inventory ควร Rollback ถ้าไม่มีรายการ
            await connection.rollback(); 
            return res.status(404).json({ status: 'error', message: 'No inventory items found associated with this GRN to revert.' });
        }

        // 5. Revert stock for each item and check for sufficient quantity
        for (const item of items) {
            const { VariantID, ReceivedQuantity, LocationID } = item;
            
            // Check if there is enough stock to revert in the Inventory table
            const [inventoryRows] = await connection.execute(
                `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                [VariantID, LocationID]
            );
            
            const currentQuantity = inventoryRows[0]?.QuantityOnHand || 0;
            if (currentQuantity < ReceivedQuantity) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Cannot cancel GRN. Insufficient stock to revert for item with VariantID ${VariantID} at location ${LocationID}. Current stock: ${currentQuantity}, Quantity to revert: ${ReceivedQuantity}.` });
            }

            // Revert the stock quantity in the Inventory table
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand - ? WHERE VariantID = ? AND LocationID = ?`,
                [ReceivedQuantity, VariantID, LocationID]
            );

            // Log the cancellation transaction
            await connection.execute(
                `INSERT INTO Transactions (
                    VariantID, TransactionType, Quantity, SourceTarget, ReferenceID, UserID, Notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    VariantID,
                    'OUT', // Reverting stock is an 'OUT' transaction
                    ReceivedQuantity,
                    'GRN Cancellation',
                    grnIdNum, // ใช้ grnIdNum
                    receiverUserId,
                    `Cancelled GRN ${grnIdNum}`
                ]
            );
        }

        // 6. Update the main GRN record status
        await connection.execute(
            `UPDATE PurchaseOrders SET Status = 'Cancelled' WHERE PurchaseOrderID = ?`,
            [grnIdNum] // ใช้ grnIdNum
        );

        await connection.commit();
        return res.json({ status: 'success', message: `GRN ${grnIdNum} cancelled successfully and stock reverted.` });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error cancelling GRN:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to cancel GRN.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// แก้ไขสินค้า
/**
 * @route PUT /api/products/variants/:variantId
 * @desc Updates an existing product variant and its related product and inventory data.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put("/api/products/variants/:variantId", authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { variantId } = req.params;

        // --- 1. Route Parameter Validation ---
        const variantIdNum = parseInt(variantId, 10);
        
        if (!variantId || isNaN(variantIdNum) || variantIdNum <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Invalid Variant ID format. ID must be a positive integer.",
            });
        }
        // --- End Route Validation ---

        const body = req.body;
        const {
            productName,
            description,
            categoryName,
            supplierName,
            color,
            size,
            material,
            costPrice,
            salePrice,
            reorderPoint,
            unitOfMeasure,
            quantityOnHand,
            locationName,
        } = body;
        
        // --- 2. Detailed Body Validation and Parsing ---
        
        // --- 2.1 String Length Validation ---
        if (productName && productName.length > NAME_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Product Name cannot exceed ${NAME_MAX_LENGTH} characters.` });
        }
        if (description && description.length > DESCRIPTION_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.` });
        }
        if (supplierName && supplierName.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Supplier Name cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (categoryName && categoryName.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Category Name cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (locationName && locationName.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Location Name cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (color && color.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Color cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (size && size.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Size cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (material && material.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Material cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        if (unitOfMeasure && unitOfMeasure.length > DETAIL_MAX_LENGTH) {
            return res.status(400).json({ status: "error", message: `Unit of Measure cannot exceed ${DETAIL_MAX_LENGTH} characters.` });
        }
        
        // --- 2.2 Numerical Validation and Parsing ---
        let costPriceNum = costPrice !== undefined ? parseFloat(costPrice) : undefined;
        let salePriceNum = salePrice !== undefined ? parseFloat(salePrice) : undefined;
        let reorderPointNum = reorderPoint !== undefined ? parseInt(reorderPoint, 10) : undefined;
        let quantityOnHandNum = quantityOnHand !== undefined ? parseInt(quantityOnHand, 10) : undefined;

        if (costPriceNum !== undefined) {
            if (isNaN(costPriceNum) || costPriceNum < 0) {
                return res.status(400).json({ status: "error", message: `Cost Price is invalid or negative.` });
            }
        }
        if (salePriceNum !== undefined) {
            if (isNaN(salePriceNum) || salePriceNum < 0) {
                return res.status(400).json({ status: "error", message: `Sale Price is invalid or negative.` });
            }
        }
        if (reorderPointNum !== undefined) {
            if (isNaN(reorderPointNum) || reorderPointNum < 0 || !Number.isInteger(reorderPointNum)) {
                return res.status(400).json({ status: "error", message: "Reorder Point must be a non-negative integer." });
            }
        }
        if (quantityOnHandNum !== undefined) {
            if (isNaN(quantityOnHandNum) || quantityOnHandNum < 0 || !Number.isInteger(quantityOnHandNum) || quantityOnHandNum > MAX_QUANTITY) {
                return res.status(400).json({ status: "error", message: `Quantity on Hand must be a non-negative integer, max ${MAX_QUANTITY}.` });
            }
        }
        
        // --- 2.3 Business Logic Validation ---
        // Only check if both new values are provided. If only one is provided, we assume DB handles it.
        if (costPriceNum !== undefined && salePriceNum !== undefined && salePriceNum < costPriceNum) {
             return res.status(400).json({ status: "error", message: "Sale Price must be greater than or equal to Cost Price." });
        }
        
        // --- End Detailed Validation ---

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // --- 1. Find the ProductID associated with this VariantID ---
        const [variantRows] = await connection.execute(
            `SELECT ProductID FROM ProductVariants WHERE VariantID = ?`,
            [variantIdNum] // ใช้ variantIdNum
        );
        if (variantRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: "error", message: "Product variant not found." });
        }
        const productId = variantRows[0].ProductID;

        // --- 2. Handle Supplier (Check and/or create) ---
        let supplierId = null;
        if (supplierName) {
            const [existingSupplier] = await connection.execute(
                `SELECT SupplierID FROM Suppliers WHERE SupplierName = ?`,
                [supplierName]
            );
            if (existingSupplier.length > 0) {
                supplierId = existingSupplier[0].SupplierID;
            } else {
                // *** แก้ไข: ลบ IsActive ออกเนื่องจากฐานข้อมูลไม่มีคอลัมน์นี้ ***
                const [newSupplierResult] = await connection.execute(
                    `INSERT INTO Suppliers (SupplierName) VALUES (?)`,
                    [supplierName]
                );
                supplierId = newSupplierResult.insertId;
            }
        }

        // --- 3. Handle Category (Check and/or create) ---
        let categoryId = null;
        if (categoryName) {
            const [existingCategory] = await connection.execute(
                `SELECT CategoryID FROM Categories WHERE CategoryName = ?`,
                [categoryName]
            );
            if (existingCategory.length > 0) {
                categoryId = existingCategory[0].CategoryID;
            } else {
                const [newCategoryResult] = await connection.execute(
                    `INSERT INTO Categories (CategoryName) VALUES (?)`,
                    [categoryName]
                );
                categoryId = newCategoryResult.insertId;
            }
        }

        // --- 4. Handle Location (Check and/or create) ---
        let locationId = null;
        if (locationName) {
            const [existingLocation] = await connection.execute(
                `SELECT LocationID FROM Locations WHERE LocationName = ?`,
                [locationName]
            );
            if (existingLocation.length > 0) {
                locationId = existingLocation[0].LocationID;
            } else {
                const [newLocationResult] = await connection.execute(
                    `INSERT INTO Locations (LocationName) VALUES (?)`,
                    [locationName]
                );
                locationId = newLocationResult.insertId;
            }
        }

        // --- 5. Update Products table ---
        await connection.execute(
            `UPDATE Products SET
                ProductName = COALESCE(?, ProductName),
                Description = COALESCE(?, Description),
                CategoryID = COALESCE(?, CategoryID),
                SupplierID = COALESCE(?, SupplierID)
            WHERE ProductID = ?`,
            [productName, description, categoryId, supplierId, productId]
        );

        // --- 6. Update ProductVariants table ---
        await connection.execute(
            `UPDATE ProductVariants SET
                Color = COALESCE(?, Color),
                Size = COALESCE(?, Size),
                Material = COALESCE(?, Material),
                CostPrice = COALESCE(?, CostPrice),
                SalePrice = COALESCE(?, SalePrice),
                ReorderPoint = COALESCE(?, ReorderPoint),
                UnitOfMeasure = COALESCE(?, UnitOfMeasure)
            WHERE VariantID = ?`,
            [color, size, material, costPriceNum, salePriceNum, reorderPointNum, unitOfMeasure, variantIdNum] // ใช้ Number variables
        );

        // --- 7. Update or Insert into Inventory table ---
        const [inventoryRows] = await connection.execute(
            `SELECT InventoryID FROM inventory WHERE VariantID = ?`,
            [variantIdNum] // ใช้ variantIdNum
        );

        if (inventoryRows.length > 0) {
            await connection.execute(
                `UPDATE inventory SET
                    QuantityOnHand = COALESCE(?, QuantityOnHand),
                    LocationID = COALESCE(?, LocationID)
                WHERE VariantID = ?`,
                [quantityOnHandNum, locationId, variantIdNum] // ใช้ Number variables
            );
        } else if (quantityOnHandNum !== undefined && quantityOnHandNum !== null) {
            // Handle case where no inventory record exists but new quantity is provided
            const defaultLocationId = 1; // Assuming a default location exists
            const finalLocationId = locationId !== null ? locationId : defaultLocationId;
            await connection.execute(
                `INSERT INTO inventory (VariantID, QuantityOnHand, LocationID) VALUES (?, ?, ?)`,
                [variantIdNum, quantityOnHandNum, finalLocationId] // ใช้ Number variables
            );
        }

        await connection.commit();

        return res.status(200).json({
            status: "success",
            message: "Product variant and related data updated successfully.",
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error(`Error updating product variant with ID ${req.params.variantId}:`, error);
        return res.status(500).json({
            status: "error",
            message: "Failed to update product variant.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// ลบสินค้า แต่หลักการคือซ่อนสินค้า
/**
 * @route DELETE /api/products/variants/:variantId
 * @desc Deletes a product variant and its associated inventory.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.delete("/api/products/variants/:variantId", authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { variantId } = req.params;

        // --- 1. Validation for variantId ---
        const variantIdNum = parseInt(variantId);

        if (!variantId || isNaN(variantIdNum) || variantIdNum <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Invalid Variant ID format. ID must be a positive integer.",
            });
        }
        // --- End Validation ---

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 1. Get the ProductID associated with the variant
        // ใช้ variantIdNum ที่ถูก validate แล้ว
        const [variantRows] = await connection.execute(
            `SELECT ProductID FROM ProductVariants WHERE VariantID = ?`,
            [variantIdNum]
        );
        if (variantRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: "error", message: "Product variant not found." });
        }
        const productId = variantRows[0].ProductID;

        // 2. Deactivate the product variant instead of deleting it.
        // ใช้ variantIdNum ที่ถูก validate แล้ว
        await connection.execute(`UPDATE ProductVariants SET IsActive = ? WHERE VariantID = ?`, [0, variantIdNum]);

        // 3. Count remaining active variants for the product
        const [remainingVariants] = await connection.execute(
            `SELECT COUNT(*) as count FROM ProductVariants WHERE ProductID = ? AND IsActive = ?`,
            [productId, 1]
        );

        // 4. If there are no other active variants, deactivate the main product as well.
        if (remainingVariants[0].count === 0) {
            await connection.execute(`UPDATE Products SET IsActive = ? WHERE ProductID = ?`, [0, productId]);
        }

        await connection.commit();

        return res.status(200).json({
            status: "success",
            message: "Product variant and its parent product (if applicable) have been deactivated successfully.",
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error(`Error deactivating product variant with ID ${req.params.variantId}:`, error);
        return res.status(500).json({
            status: "error",
            message: "Failed to deactivate product variant.",
            error: error.message,
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// API สำหรับการสร้างรายการขายจากหน้า POS
app.post('/api/sales-order', authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
    let connection;
    try {
        // ลบ customerName ออกจากการรับค่า เนื่องจากเราใช้ CustomerID ที่กำหนดตายตัว
        const { saleDate, salesStatus = 'Completed', items } = req.body;
        
        // Use robust user ID retrieval
        const salesUserId = req.user.userId || req.user.id || req.user.UserID;

        if (!salesUserId) {
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }

        // --- 1. Basic & Initial Validation ---
        // ตรวจสอบเฉพาะ saleDate และ items เท่านั้น
        if (!saleDate || !items || items.length === 0) {
            return res.status(400).json({ status: 'error', message: 'Incomplete data provided. Sale date and at least one item are required.' });
        }
        
        const dateTest = new Date(saleDate);
        if (isNaN(dateTest)) {
            return res.status(400).json({ status: 'error', message: 'Invalid format for saleDate.' });
        }

        // --- 2. Item-level Validation & Pre-calculation Setup ---
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const { sku, quantity, unitPrice, discountPerUnit, discountPerItem } = item;
            
            // Check required item fields
            if (!sku || quantity === undefined) {
                return res.status(400).json({ status: 'error', message: `Item at index ${i} is missing SKU or Quantity.` });
            }

            // SKU format and length
            if (sku.length > SKU_MAX_LENGTH) {
                return res.status(400).json({ status: 'error', message: `SKU length at index ${i} exceeds ${SKU_MAX_LENGTH}.` });
            }

            // Quantity validation (must be positive integer and within max limit)
            const quantityNum = parseInt(quantity, 10);
            if (isNaN(quantityNum) || !Number.isInteger(quantityNum) || quantityNum <= 0 || quantityNum > MAX_QUANTITY) {
                 return res.status(400).json({ status: 'error', message: `Quantity at index ${i} must be a positive integer, max ${MAX_QUANTITY}.` });
            }
            // Update item quantity to validated number
            item.quantity = quantityNum; 

            // Unit Price validation (must be non-negative)
            if (unitPrice !== undefined && unitPrice !== null) {
                const unitPriceNum = parseFloat(unitPrice);
                if (isNaN(unitPriceNum) || unitPriceNum < 0) {
                    return res.status(400).json({ status: 'error', message: `Unit Price at index ${i} is invalid or negative.` });
                }
                item.unitPrice = unitPriceNum;
            }

            // Discount validation (must be non-negative)
            if (discountPerUnit !== undefined && discountPerUnit !== null) {
                const discountPerUnitNum = parseFloat(discountPerUnit);
                if (isNaN(discountPerUnitNum) || discountPerUnitNum < 0) {
                    return res.status(400).json({ status: 'error', message: `Discount Per Unit at index ${i} is invalid or negative.` });
                }
                item.discountPerUnit = discountPerUnitNum;
            }
            
            if (discountPerItem !== undefined && discountPerItem !== null) {
                const discountPerItemNum = parseFloat(discountPerItem);
                if (isNaN(discountPerItemNum) || discountPerItemNum < 0) {
                    return res.status(400).json({ status: 'error', message: `Discount Per Item at index ${i} is invalid or negative.` });
                }
                item.discountPerItem = discountPerItemNum;
            }
        }
        // --- End Item Validation ---


        // รวมวันที่ที่ผู้ใช้เลือกเข้ากับเวลาปัจจุบันของเซิร์ฟเวอร์ (Time Zone Handling)
        const userSelectedDate = new Date(saleDate);
        const serverCurrentTime = new Date();
        const localOffset = serverCurrentTime.getTimezoneOffset() * 60000;
        const localTime = new Date(serverCurrentTime.getTime() - localOffset);

        userSelectedDate.setHours(localTime.getHours());
        userSelectedDate.setMinutes(localTime.getMinutes());
        userSelectedDate.setSeconds(localTime.getSeconds());
        userSelectedDate.setMilliseconds(localTime.getMilliseconds());
        const finalTimestamp = userSelectedDate.toISOString().slice(0, 19).replace('T', ' ');

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 1. ค้นหา Location ID ของผู้ใช้โดยอัตโนมัติจากตาราง Users
        const [userLocation] = await connection.execute(
            `SELECT LocationID FROM Users WHERE UserID = ?`,
            [salesUserId]
        );
        if (userLocation.length === 0 || !userLocation[0].LocationID) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'User is not assigned to a location.' });
        }
        const locationId = userLocation[0].LocationID;

        // กำหนด CustomerID เป็น 2 โดยตรง (แก้ไขกลับไปเป็น 2 ตามที่ร้องขอ)
        const customerId = 2;

        // 3. สร้าง Sales Order
        let totalOrderAmount = 0;

        const [soResult] = await connection.execute(
            `INSERT INTO SalesOrders (CustomerID, OrderDate, Status, TotalAmount, UserID) VALUES (?, ?, ?, ?, ?)`,
            [customerId, finalTimestamp, salesStatus, totalOrderAmount, salesUserId]
        );
        const salesOrderId = soResult.insertId;

        // 4. วนลูปผ่านรายการสินค้า
        for (const item of items) {
            const { sku, quantity, unitPrice, discountPerUnit = 0, discountPerItem = 0 } = item; // Use validated/parsed numbers here

            // a) ค้นหา Product Variant (เพิ่มเงื่อนไข IsActive = 1)
            const [variantRows] = await connection.execute(
                `SELECT VariantID, SalePrice FROM ProductVariants WHERE SKU = ? AND IsActive = 1`,
                [sku]
            );

            if (variantRows.length === 0) {
                await connection.rollback();
                // ปรับปรุงข้อความ Error ให้สื่อถึงสินค้าที่ไม่มีหรือถูก Deactivate
                return res.status(404).json({ status: 'error', message: `Product variant with SKU '${sku}' not found or is currently inactive.` });
            }
            const { VariantID, SalePrice: currentSalePrice } = variantRows[0];

            // Use provided unitPrice (already parsed) or currentSalePrice as fallback
            const itemUnitPrice = unitPrice !== undefined ? unitPrice : currentSalePrice;
            const subtotal = (quantity * itemUnitPrice) - (discountPerUnit * quantity) - discountPerItem;
            totalOrderAmount += subtotal;

            // b) ตรวจสอบจำนวนสต็อกจาก Location ของผู้ใช้
            const [inventoryRows] = await connection.execute(
                `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                [VariantID, locationId]
            );
            const currentQuantity = inventoryRows.length > 0 ? inventoryRows[0].QuantityOnHand : 0;
            if (currentQuantity < quantity) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Insufficient stock for SKU '${sku}'. Available: ${currentQuantity}, Requested: ${quantity}` });
            }

            // c) บันทึก SalesOrderItems
            await connection.execute(
                `INSERT INTO salesorderitems (SaleOrderID, VariantID, QuantitySold, UnitPrice, DiscountPerUnit, DiscountPerItem) VALUES (?, ?, ?, ?, ?, ?)`,
                [salesOrderId, VariantID, quantity, itemUnitPrice, discountPerUnit, discountPerItem]
            );

            // d) อัปเดตสต็อกใน Location ของผู้ใช้
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand - ? WHERE VariantID = ? AND LocationID = ?`,
                [quantity, VariantID, locationId]
            );

            // e) บันทึก Transaction
            await connection.execute(
                `INSERT INTO Transactions (VariantID, TransactionType, Quantity, SourceTarget, ReferenceID, UserID, Notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [VariantID, 'OUT', quantity, 'Sales Order', salesOrderId, salesUserId, `Sold via Sales Order`]
            );
        }

        // 5. อัปเดต TotalAmount ใน SalesOrder
        await connection.execute(
            `UPDATE SalesOrders SET TotalAmount = ? WHERE SaleOrderID = ?`,
            [totalOrderAmount, salesOrderId]
        );

        await connection.commit();

        const formattedSalesOrderId = `SO-${String(salesOrderId).padStart(5, '0')}`;
        return res.status(201).json({
            status: 'success',
            message: 'Sales order created successfully and inventory updated.',
            data: {
                salesOrderId: formattedSalesOrderId,
                totalAmount: totalOrderAmount
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error creating sales order:', error);

        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.message.includes('token')) {
            return res.status(401).json({ status: 'error', message: 'Invalid or expired token.' });
        }

        return res.status(500).json({
            status: 'error',
            message: 'Failed to create sales order.',
            error: error.message
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// API สำหรับการสร้างใบจ่ายสินค้า โดยใช้ตาราง SalesOrders
app.post('/api/delivery-note', authenticateToken, checkRole(['Admin']), async (req, res) => {
    let connection;
    try {
        // ดึงข้อมูลที่จำเป็นจาก request body
        const { items, customerName, deliveryDate } = req.body;
        
        // Use robust user ID retrieval
        const userId = req.user.userId || req.user.id || req.user.UserID;

        // --- 1. Basic & Initial Validation ---
        if (!userId) {
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }
        if (!items || items.length === 0 || !customerName || !deliveryDate) {
            return res.status(400).json({ status: 'error', message: 'Missing required data: items, customerName, or deliveryDate.' });
        }

        // Customer Name Validation
        if (customerName.length > CUSTOMER_NAME_MAX_LENGTH) {
            return res.status(400).json({ status: 'error', message: `Customer name cannot exceed ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
        }

        // Date Validation
        const dateTest = new Date(deliveryDate);
        if (isNaN(dateTest)) {
            return res.status(400).json({ status: 'error', message: 'Invalid format for deliveryDate.' });
        }
        
        // --- 2. Item-level Validation & Pre-calculation Setup ---
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const { sku, quantity, discountPerUnit, discountPerItem } = item;
            
            // Check required item fields
            if (!sku || quantity === undefined) {
                return res.status(400).json({ status: 'error', message: `Item at index ${i} is missing SKU or Quantity.` });
            }

            // SKU format and length
            if (sku.length > SKU_MAX_LENGTH) {
                return res.status(400).json({ status: 'error', message: `SKU length at index ${i} exceeds ${SKU_MAX_LENGTH}.` });
            }

            // Quantity validation (must be positive integer and within max limit)
            const quantityNum = parseInt(quantity, 10);
            if (isNaN(quantityNum) || !Number.isInteger(quantityNum) || quantityNum <= 0 || quantityNum > MAX_QUANTITY) {
                 return res.status(400).json({ status: 'error', message: `Quantity at index ${i} must be a positive integer, max ${MAX_QUANTITY}.` });
            }
            item.quantity = quantityNum; // Update item quantity to validated number

            // Discount validation (must be non-negative)
            const discountPerUnitNum = discountPerUnit !== undefined && discountPerUnit !== null ? parseFloat(discountPerUnit) : 0;
            if (isNaN(discountPerUnitNum) || discountPerUnitNum < 0) {
                return res.status(400).json({ status: 'error', message: `Discount Per Unit at index ${i} is invalid or negative.` });
            }
            item.discountPerUnit = discountPerUnitNum;

            const discountPerItemNum = discountPerItem !== undefined && discountPerItem !== null ? parseFloat(discountPerItem) : 0;
            if (isNaN(discountPerItemNum) || discountPerItemNum < 0) {
                return res.status(400).json({ status: 'error', message: `Discount Per Item at index ${i} is invalid or negative.` });
            }
            item.discountPerItem = discountPerItemNum;
        }
        // --- End Item Validation ---


        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 3. ค้นหา Location ID ของผู้ใช้โดยอัตโนมัติจากตาราง Users
        const [userLocation] = await connection.execute(
            `SELECT LocationID FROM Users WHERE UserID = ?`,
            [userId]
        );
        if (userLocation.length === 0 || !userLocation[0].LocationID) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'User is not assigned to a location.' });
        }
        const sourceLocationId = userLocation[0].LocationID;

        // 4. Time Zone Handling: รวมวันที่ที่ผู้ใช้เลือกเข้ากับเวลาปัจจุบันของเซิร์ฟเวอร์
        const userSelectedDate = new Date(deliveryDate);
        const serverCurrentTime = new Date();
        const localOffset = serverCurrentTime.getTimezoneOffset() * 60000;
        const localTime = new Date(serverCurrentTime.getTime() - localOffset);

        userSelectedDate.setHours(localTime.getHours());
        userSelectedDate.setMinutes(localTime.getMinutes());
        userSelectedDate.setSeconds(localTime.getSeconds());
        userSelectedDate.setMilliseconds(localTime.getMilliseconds());
        const finalTimestamp = userSelectedDate.toISOString().slice(0, 19).replace('T', ' ');


        // 5. ตรวจสอบและ/หรือสร้างลูกค้าใหม่ (ใช้ CustomerName)
        let customerId;
        const [customerRows] = await connection.execute(
            `SELECT CustomerID FROM Customers WHERE CustomerName = ?`,
            [customerName]
        );
        
        if (customerRows.length > 0) {
            customerId = customerRows[0].CustomerID;
        } else {
            // หากไม่พบลูกค้า ให้สร้างลูกค้าใหม่
            const [newCustomerResult] = await connection.execute(
                `INSERT INTO Customers (CustomerName) VALUES (?)`,
                [customerName]
            );
            customerId = newCustomerResult.insertId;
        }
        
        // 6. คำนวณราคารวมทั้งหมดของรายการสินค้าในใบจ่าย
        let totalOrderAmount = 0;

        // วนลูปผ่านแต่ละรายการสินค้าเพื่อดึงข้อมูลราคาและคำนวณยอดรวม (ไม่ต้องวนซ้ำเพราะใช้ข้อมูล items ที่ถูก Validate แล้ว)
        for (const item of items) {
            const { sku, quantity, discountPerItem } = item; // ใช้ quantity ที่ถูก Validate แล้ว

            // a) ดึงข้อมูล Variant และราคาขาย
            const [variantRows] = await connection.execute(
                `SELECT VariantID, SalePrice, IsActive FROM ProductVariants WHERE SKU = ?`,
                [sku]
            );

            if (variantRows.length === 0 || variantRows[0].IsActive === 0) {
                await connection.rollback();
                return res.status(404).json({ status: 'error', message: `Product variant with SKU '${sku}' not found or is inactive.` });
            }

            const sellingPrice = variantRows[0].SalePrice;
            totalOrderAmount += (quantity * (sellingPrice || 0)) - (discountPerItem || 0);
        }

        // 7. สร้าง Sales Order Header (ใช้เป็นหัวเอกสารใบจ่ายสินค้า)
        const salesStatus = 'Completed'; // กำหนดสถานะตายตัวสำหรับใบจ่ายสินค้า
        const [saleOrderResult] = await connection.execute(
            `INSERT INTO SalesOrders (CustomerID, OrderDate, Status, TotalAmount, UserID) VALUES (?, ?, ?, ?, ?)`,
            [customerId, finalTimestamp, salesStatus, totalOrderAmount, userId]
        );
        const saleOrderId = saleOrderResult.insertId;

        // 8. วนลูปผ่านแต่ละรายการสินค้าเพื่ออัปเดตสต็อกและสร้าง Sales Order Items
        for (const item of items) {
            const { sku, quantity, discountPerUnit, discountPerItem } = item;
            
            // a) ค้นหา VariantID และดึงราคาขายอีกครั้งเพื่อใช้บันทึก (จำเป็นต้องค้นหาอีกครั้งเพื่อความปลอดภัยของ Transaction)
            const [variantAndPriceRows] = await connection.execute(
                `SELECT VariantID, SalePrice FROM ProductVariants WHERE SKU = ? AND IsActive = 1`,
                [sku]
            );
            const variantId = variantAndPriceRows[0].VariantID;
            const sellingPrice = variantAndPriceRows[0].SalePrice;

            // b) ตรวจสอบจำนวนสต็อกใน Location ที่ต้องการจ่าย
            const [inventoryRows] = await connection.execute(
                `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                [variantId, sourceLocationId]
            );
            const currentQuantity = inventoryRows.length > 0 ? inventoryRows[0].QuantityOnHand : 0;
            if (currentQuantity < quantity) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Insufficient stock for SKU '${sku}' at location ${sourceLocationId}. Available: ${currentQuantity}, Requested: ${quantity}` });
            }

            // c) อัปเดตสต็อกใน Location ที่จ่าย
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand - ? WHERE VariantID = ? AND LocationID = ?`,
                [quantity, variantId, sourceLocationId]
            );

            // d) สร้าง Sales Order Item โดยใช้ราคาจากฐานข้อมูล
            await connection.execute(
                `INSERT INTO SalesOrderItems (SaleOrderID, VariantID, QuantitySold, UnitPrice, DiscountPerUnit, DiscountPerItem) VALUES (?, ?, ?, ?, ?, ?)`,
                [saleOrderId, variantId, quantity, sellingPrice, discountPerUnit, discountPerItem]
            );
            
            // e) บันทึก Transaction เพื่อติดตามการเคลื่อนไหวของสินค้า
            await connection.execute(
                `INSERT INTO Transactions (
                    VariantID, TransactionType, Quantity, SourceTarget, ReferenceID, UserID, Notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [variantId, 'OUT', quantity, 'Delivery Note', saleOrderId, userId, `Issued via Delivery Note`]
            );
        }

        await connection.commit();
        // สร้างรหัสใบจ่ายสินค้าใหม่ที่มี Prefix "SO-"
        const formattedDeliveryNoteId = `SO-${String(saleOrderId).padStart(5, '0')}`;

        res.status(200).json({
            status: 'success',
            message: 'Delivery note created successfully and inventory updated.',
            deliveryNoteId: formattedDeliveryNoteId // ส่งรหัสใหม่กลับไป
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Failed to create delivery note:', error);
        res.status(500).json({ status: 'error', message: 'An internal server error occurred.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


/**
 * @route PUT /api/sales-order/:orderId
 * @desc Updates an existing sales order, including its items and stock quantities.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put('/api/sales-order/:orderId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { orderId } = req.params;

        // --- 0. Route ID Validation ---
        const orderIdNum = parseInt(orderId, 10);
        if (isNaN(orderIdNum) || orderIdNum <= 0) {
            return res.status(400).json({ status: 'error', message: 'Invalid Sales Order ID format. Must be a positive integer.' });
        }

        const { customerName, OrderDate, items, Status } = req.body;
        const salesUserId = req.user.userId || req.user.id || req.user.UserID;

        if (!salesUserId) {
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }

        // --- 1. Basic & Header Validation ---
        if (!items || items.length === 0) {
            return res.status(400).json({ status: 'error', message: 'No items provided for sales order.' });
        }
        if (!customerName) {
            return res.status(400).json({ status: 'error', message: 'Customer Name is required.' });
        }
        if (customerName.length > CUSTOMER_NAME_MAX_LENGTH) {
             return res.status(400).json({ status: 'error', message: `Customer name cannot exceed ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
        }
        if (!OrderDate) {
            return res.status(400).json({ status: 'error', message: 'Order date is required.' });
        }
        const dateTest = new Date(OrderDate);
        if (isNaN(dateTest)) {
            return res.status(400).json({ status: 'error', message: 'Invalid format for OrderDate.' });
        }
        
        // --- 2. Item-level Validation & Data Sanitization ---
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const { sku, quantity, unitPrice, discountPerUnit, discountPerItem } = item;

            // Check required item fields
            if (!sku || quantity === undefined) {
                return res.status(400).json({ status: 'error', message: `Item at index ${i} is missing SKU or Quantity.` });
            }

            // SKU length validation
            if (sku.length > SKU_MAX_LENGTH) {
                return res.status(400).json({ status: 'error', message: `SKU length at index ${i} exceeds ${SKU_MAX_LENGTH}.` });
            }

            // Quantity validation (must be positive integer and within max limit)
            const quantityNum = parseInt(quantity, 10);
            if (isNaN(quantityNum) || !Number.isInteger(quantityNum) || quantityNum <= 0 || quantityNum > MAX_QUANTITY) {
                 return res.status(400).json({ status: 'error', message: `Quantity at index ${i} must be a positive integer, max ${MAX_QUANTITY}.` });
            }
            item.quantity = quantityNum; 
            
            // Price and Discount Validation (must be non-negative)
            const unitPriceNum = unitPrice !== undefined && unitPrice !== null ? parseFloat(unitPrice) : null;
            if (unitPriceNum !== null && (isNaN(unitPriceNum) || unitPriceNum < 0)) {
                return res.status(400).json({ status: 'error', message: `Unit Price at index ${i} is invalid or negative.` });
            }
            item.unitPrice = unitPriceNum;

            const discountPerUnitNum = discountPerUnit !== undefined && discountPerUnit !== null ? parseFloat(discountPerUnit) : 0;
            if (isNaN(discountPerUnitNum) || discountPerUnitNum < 0) {
                return res.status(400).json({ status: 'error', message: `Discount Per Unit at index ${i} is invalid or negative.` });
            }
            item.discountPerUnit = discountPerUnitNum;

            const discountPerItemNum = discountPerItem !== undefined && discountPerItem !== null ? parseFloat(discountPerItem) : 0;
            if (isNaN(discountPerItemNum) || discountPerItemNum < 0) {
                return res.status(400).json({ status: 'error', message: `Discount Per Item at index ${i} is invalid or negative.` });
            }
            item.discountPerItem = discountPerItemNum;
        }
        // --- End Item Validation ---
        
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 3. Fetch the CustomerID based on the provided customerName
        const [customerRows] = await connection.execute(
            `SELECT CustomerID FROM Customers WHERE CustomerName = ?`,
            [customerName]
        );
        if (customerRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: `Customer with name '${customerName}' not found.` });
        }
        const customerId = customerRows[0].CustomerID;

        // 4. Fetch the current sales order to get its original status and other details
        const [existingOrder] = await connection.execute(
            `SELECT * FROM SalesOrders WHERE SaleOrderID = ?`,
            [orderIdNum]
        );
        if (existingOrder.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'Sales Order not found.' });
        }
        const originalStatus = existingOrder[0].Status;
        
        const finalStatus = Status || originalStatus;

        // 5. Fetch user's location to manage inventory
        const [userLocation] = await connection.execute(
            `SELECT LocationID FROM Users WHERE UserID = ?`,
            [salesUserId]
        );
        if (userLocation.length === 0 || !userLocation[0].LocationID) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'User is not assigned to a location.' });
        }
        const locationId = userLocation[0].LocationID;
        
        // 6. Fetch all existing items of the order to revert stock
        const [existingItems] = await connection.execute(
            `SELECT VariantID, QuantitySold FROM SalesOrderItems WHERE SaleOrderID = ?`,
            [orderIdNum]
        );
        
        // Revert stock for all original items
        for (const item of existingItems) {
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand + ? WHERE VariantID = ? AND LocationID = ?`,
                [item.QuantitySold, item.VariantID, locationId]
            );
        }

        // Delete original transactions and order items
        await connection.execute(
            `DELETE FROM Transactions WHERE ReferenceID = ? AND SourceTarget = 'Sales Order'`,
            [orderIdNum]
        );
        await connection.execute(
            `DELETE FROM SalesOrderItems WHERE SaleOrderID = ?`,
            [orderIdNum]
        );

        // 7. Process new items and update stock
        let totalAmount = 0;

        for (const newItem of items) {
            // Check if product is active
            const [variantRows] = await connection.execute(
                `SELECT VariantID, SalePrice, IsActive FROM ProductVariants WHERE SKU = ?`,
                [newItem.sku]
            );
            if (variantRows.length === 0 || variantRows[0].IsActive === 0) {
                await connection.rollback();
                return res.status(404).json({ status: 'error', message: `Product variant with SKU '${newItem.sku}' not found or is inactive.` });
            }
            const { VariantID, SalePrice: currentSalePrice } = variantRows[0];
            
            const itemUnitPrice = newItem.unitPrice !== null ? newItem.unitPrice : currentSalePrice;
            
            // Calculate subtotal using validated/parsed numbers
            const subtotal = (newItem.quantity * itemUnitPrice) - (newItem.discountPerUnit * newItem.quantity) - newItem.discountPerItem;
            totalAmount += subtotal;

            // Check new stock availability
            const [inventoryRows] = await connection.execute(
                `SELECT QuantityOnHand FROM Inventory WHERE VariantID = ? AND LocationID = ?`,
                [VariantID, locationId]
            );
            const currentQuantity = inventoryRows.length > 0 ? inventoryRows[0].QuantityOnHand : 0;
            if (currentQuantity < newItem.quantity) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Insufficient stock for SKU '${newItem.sku}' after update. Available: ${currentQuantity}, Requested: ${newItem.quantity}` });
            }

            // Insert new sales order item
            await connection.execute(
                `INSERT INTO SalesOrderItems (SaleOrderID, VariantID, QuantitySold, UnitPrice, DiscountPerUnit, DiscountPerItem) VALUES (?, ?, ?, ?, ?, ?)`,
                [orderIdNum, VariantID, newItem.quantity, itemUnitPrice, newItem.discountPerUnit, newItem.discountPerItem]
            );

            // Update inventory
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand - ? WHERE VariantID = ? AND LocationID = ?`,
                [newItem.quantity, VariantID, locationId]
            );

            // Create new transaction record
            await connection.execute(
                `INSERT INTO Transactions (VariantID, TransactionType, Quantity, SourceTarget, ReferenceID, UserID, Notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [VariantID, 'OUT', newItem.quantity, 'Sales Order', orderIdNum, salesUserId, `Updated via Sales Order ${orderIdNum}`]
            );
        }
        
        // 8. Update the main Sales Order record (Time Zone Handling for OrderDate)
        const dateString = new Date(OrderDate).toISOString().slice(0, 19).replace('T', ' ');

        await connection.execute(
            `UPDATE SalesOrders SET CustomerID = ?, OrderDate = ?, Status = ?, TotalAmount = ?, UserID = ? WHERE SaleOrderID = ?`,
            [customerId, dateString, finalStatus, totalAmount, salesUserId, orderIdNum]
        );

        await connection.commit();
        
        const formattedSalesOrderId = `SO-${String(orderIdNum).padStart(5, '0')}`;
        return res.json({
            status: 'success',
            message: 'Sales order updated successfully.',
            data: {
                salesOrderId: formattedSalesOrderId,
                totalAmount: totalAmount,
                finalStatus: finalStatus,
                customerId: customerId
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error updating sales order:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Failed to update sales order.',
            error: error.message
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

/**
 * @route PUT /api/sales-order/:salesOrderId/cancel
 * @desc Cancels a Sales Order and reverts stock.
 * @access PROTECTED (Requires 'Admin' role)
 */
app.put('/api/sales-order/:salesOrderId/cancel', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        const { salesOrderId } = req.params;
        const salesOrderIdNum = parseInt(salesOrderId, 10);

        // --- 1. Input Validation for Route Parameter ---
        if (!salesOrderId || isNaN(salesOrderIdNum) || salesOrderIdNum <= 0) {
            return res.status(400).json({ status: 'error', message: 'Invalid Sales Order ID. Must be a positive integer.' });
        }

        // --- 2. User ID Validation ---
        // ใช้ logic ที่ทนทานในการดึง User ID
        const userId = req.user.userId || req.user.id || req.user.UserID; 
        if (!userId) {
            console.error('User ID is missing from the JWT payload.');
            // ใช้ 401 Unauthorized เนื่องจาก Token ไม่สมบูรณ์หรือไม่ได้รับอนุญาต
            return res.status(401).json({ status: 'error', message: 'User ID is missing from the authentication token payload.' });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // 3. Fetch the Sales Order to check its current status
        const [salesOrderInfo] = await connection.execute(
            `SELECT Status FROM SalesOrders WHERE SaleOrderID = ?`,
            [salesOrderIdNum] // ใช้ ID ที่เป็นตัวเลข
        );
        if (salesOrderInfo.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'Sales Order not found.' });
        }
        if (salesOrderInfo[0].Status === 'Cancelled') {
            await connection.rollback();
            return res.status(400).json({ status: 'error', message: 'Sales Order is already cancelled.' });
        }

        // 4. Fetch all items from the Sales Order and user's location
        // Note: Joining with Inventory to get LocationID assumes all items in this order originated from the same location.
        // A more robust system would store LocationID in SalesOrderItems or derive it from the user's current assignment.
        const [items] = await connection.execute(
            `SELECT soi.VariantID, soi.QuantitySold, i.LocationID
             FROM SalesOrderItems AS soi
             JOIN Inventory AS i ON soi.VariantID = i.VariantID
             WHERE soi.SaleOrderID = ?`,
            [salesOrderIdNum] // ใช้ ID ที่เป็นตัวเลข
        );

        // Check if there are any items in the sales order
        if (items.length === 0) {
            // GRN exists but has no items, still consider it valid to change status but log a warning.
            console.warn(`Sales Order ${salesOrderIdNum} found, but contains no items.`);
        }

        // 5. Revert stock for each item
        for (const item of items) {
            const { VariantID, QuantitySold, LocationID } = item;
            
            // Revert the stock quantity in the Inventory table
            await connection.execute(
                `UPDATE Inventory SET QuantityOnHand = QuantityOnHand + ? WHERE VariantID = ? AND LocationID = ?`,
                [QuantitySold, VariantID, LocationID]
            );

            // 6. Log the cancellation transaction (IN transaction)
            await connection.execute(
                `INSERT INTO Transactions (
                    VariantID,
                    TransactionType,
                    Quantity,
                    SourceTarget,
                    ReferenceID,
                    UserID,
                    Notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    VariantID,
                    'IN', // Reverting sales is an 'IN' transaction (inward flow to inventory)
                    QuantitySold,
                    'Sales Order Cancellation',
                    salesOrderIdNum, // ใช้ ID ที่เป็นตัวเลข
                    userId,
                    `Cancelled Sales Order ${salesOrderIdNum}`
                ]
            );
        }

        // 7. Update the main Sales Order record to 'Cancelled'
        await connection.execute(
            `UPDATE SalesOrders SET Status = 'Cancelled' WHERE SaleOrderID = ?`,
            [salesOrderIdNum] // ใช้ ID ที่เป็นตัวเลข
        );

        await connection.commit();
        return res.json({ status: 'success', message: 'Sales Order cancelled successfully.' });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error cancelling Sales Order:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to cancel Sales Order.', error: error.message });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// API สำหรับดึงข้อมูลลูกค้าทั้งหมด
app.get('/api/customers', authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
    let connection;
    try {
        // 1. รับการเชื่อมต่อฐานข้อมูล
        connection = await pool.getConnection();

        // 2. ดึงข้อมูลลูกค้าทั้งหมด
        // เลือกทุกคอลัมน์ที่จำเป็นจากตาราง Customers
        const [rows] = await connection.execute(
            `SELECT
                CustomerID,
                CustomerName,
                PhoneNumber,
                Email,
                ContactPerson,
                Address,
                IsActive
            FROM
                Customers
            ORDER BY CustomerName ASC` // จัดเรียงตามชื่อลูกค้า
        );

        // 3. ส่งข้อมูลกลับ
        // ไม่มีการจัดรูปแบบเพิ่มเติมเนื่องจากเป็นข้อมูลดิบของลูกค้า
        return res.json({ 
            status: 'success', 
            data: rows,
            count: rows.length // เพิ่มจำนวนรายการเพื่อความสะดวก
        });

    } catch (error) {
        // 4. จัดการข้อผิดพลาด
        console.error('Error fetching all customers:', error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch customer list.', 
            error: error.message 
        });
    } finally {
        // 5. ปล่อยการเชื่อมต่อกลับสู่ pool
        if (connection) {
            connection.release();
        }
    }
});

// API สำหรับดึงข้อมูลลูกค้าตาม CustomerID
app.get('/api/customers/:id', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    // 1. รับ Customer ID จาก URL parameter
    const customerId = req.params.id;
    let connection;

    // ตรวจสอบความถูกต้องของ Customer ID (ต้องไม่เป็นค่าว่างและเป็นตัวเลขที่ถูกต้อง)
    if (!customerId || isNaN(parseInt(customerId))) {
        return res.status(400).json({ 
            status: 'error', 
            message: 'Invalid Customer ID provided. ID must be a valid number.' 
        });
    }

    try {
        // 2. รับการเชื่อมต่อฐานข้อมูล
        connection = await pool.getConnection();

        // 3. ดึงข้อมูลลูกค้าตาม CustomerID โดยใช้คอลัมน์เดียวกับที่คุณระบุ
        const [rows] = await connection.execute(
            `SELECT
                CustomerID,
                CustomerName,
                PhoneNumber,
                Email,
                ContactPerson,
                Address,
                IsActive
            FROM
                Customers
            WHERE
                CustomerID = ?`,
            [customerId]
        );

        // 4. ตรวจสอบผลลัพธ์
        if (rows.length === 0) {
            // ไม่พบข้อมูลลูกค้า
            return res.status(404).json({ 
                status: 'error', 
                message: `Customer with ID ${customerId} not found.` 
            });
        }

        // 5. ส่งข้อมูลกลับ
        // เนื่องจากเป็นการค้นหาด้วย Primary Key จึงคาดว่าจะมีข้อมูลเดียว
        return res.json({ 
            status: 'success', 
            data: rows[0] 
        });

    } catch (error) {
        // 6. จัดการข้อผิดพลาด
        console.error(`Error fetching customer ID ${customerId}:`, error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to fetch customer data.', 
            error: error.message 
        });
    } finally {
        // 7. ปล่อยการเชื่อมต่อกลับสู่ pool
        if (connection) {
            connection.release();
        }
    }
});


// POST /api/customers: สร้างลูกค้าใหม่
// การตรวจสอบสิทธิ์: กำหนดให้เฉพาะ Admin เท่านั้นที่เข้าถึงได้
// Endpoint สำหรับการเพิ่มข้อมูลลูกค้าใหม่
// *** โค้ดนี้ถูกปรับปรุงให้รองรับคอลัมน์ UpdatedAt และ IsActive (แต่ไม่มี CreatedAt) ***
app.post('/api/customers', authenticateToken, checkRole(["Admin"]), async (req, res) => {

    // 1. รับและทำความสะอาดข้อมูล (Clean and Trim Input)
    let { 
        CustomerName, 
        PhoneNumber, 
        Email, 
        ContactPerson, 
        Address 
    } = req.body;
    
    // ทำการ Trim ช่องว่างนำหน้า/ตามหลังทันที
    CustomerName = CustomerName ? CustomerName.trim() : null;
    PhoneNumber = PhoneNumber ? PhoneNumber.trim() : null;
    Email = Email ? Email.trim() : null;
    ContactPerson = ContactPerson ? ContactPerson.trim() : null;
    Address = Address ? Address.trim() : null;

    let connection;

    // เตรียมค่า UpdatedAt และ IsActive
    // ใช้รูปแบบ 'YYYY-MM-DD HH:MM:SS' สำหรับ MySQL DATETIME/TIMESTAMP
    const now = new Date();
    const currentTimestamp = now.toISOString().slice(0, 19).replace('T', ' ');
    const isActiveStatus = 1; // 1 = Active

    // 2. ตรวจสอบความถูกต้องของข้อมูล (Validation)
    
    // CustomerName (Required)
    if (!CustomerName) {
        return res.status(400).json({ status: 'error', message: 'CustomerName is required.' });
    }
    // ใช้ชื่อตัวแปรตามที่คุณกำหนด
    if (CustomerName.length > CUSTOMER_NAME_MAX_LENGTH) { 
        return res.status(400).json({ status: 'error', message: `CustomerName exceeds maximum length of ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
    }

    // --- ส่วนที่แก้ไข: PhoneNumber (Required) ---
    if (!PhoneNumber) {
        return res.status(400).json({ status: 'error', message: 'PhoneNumber is required.' });
    }
    
    // 💥 การดัก 10 หลักอย่างเคร่งครัด (ใส่ก่อนการตรวจสอบ PHONE_MAX_LENGTH)
    if (PhoneNumber.length !== 10) {
        return res.status(400).json({ status: 'error', message: 'PhoneNumber must be exactly 10 characters/digits.' });
    }

    // การตรวจสอบความยาวสูงสุดเดิม (ส่วนนี้จะถูกดักโดยเงื่อนไข 10 หลักด้านบนถ้า PHONE_MAX_LENGTH >= 10)
    if (PhoneNumber.length > PHONE_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `PhoneNumber exceeds maximum length of ${PHONE_MAX_LENGTH} characters.` });
    }
    
    // การตรวจสอบรูปแบบเดิม
    if (!PHONE_REGEX.test(PhoneNumber)) {
        return res.status(400).json({ status: 'error', message: 'Invalid phone number format. Must be 10 digits and match the required pattern.' });
    }
    // ---------------------------------------------

    // Email (Optional)
    if (Email) {
        if (Email.length > CUSTOMER_NAME_MAX_LENGTH) { // ใช้ CUSTOMER_NAME_MAX_LENGTH เป็นค่าสูงสุดของ Email
            return res.status(400).json({ status: 'error', message: `Email exceeds maximum length of ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
        }
        if (!EMAIL_REGEX.test(Email)) {
            return res.status(400).json({ status: 'error', message: 'Invalid email format.' });
        }
    }

    // ContactPerson (Optional)
    if (ContactPerson && ContactPerson.length > CONTACT_PERSON_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `ContactPerson exceeds maximum length of ${CONTACT_PERSON_MAX_LENGTH} characters.` });
    }
    
    // Address (Optional)
    if (Address && Address.length > ADDRESS_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `Address exceeds maximum length of ${ADDRESS_MAX_LENGTH} characters.` });
    }

    try {
        connection = await pool.getConnection();

        // 3. ตรวจสอบความซ้ำซ้อนในฐานข้อมูล (Uniqueness Check)
        // ตรวจสอบเฉพาะข้อมูลที่ IsActive = 1 เท่านั้น
        
        // ตรวจสอบ Email ซ้ำ (ถ้ามีการส่งค่า Email มา)
        if (Email) {
            const [emailCheck] = await connection.execute(
                'SELECT CustomerID FROM Customers WHERE Email = ? AND IsActive = 1', 
                [Email]
            );
            if (emailCheck.length > 0) {
                return res.status(409).json({ 
                    status: 'error', 
                    message: `Conflict: Customer with email address '${Email}' already exists (Active record).` 
                });
            }
        }
        
        // ตรวจสอบ PhoneNumber ซ้ำ
        const [phoneCheck] = await connection.execute(
            'SELECT CustomerID FROM Customers WHERE PhoneNumber = ? AND IsActive = 1', 
            [PhoneNumber]
        );
        if (phoneCheck.length > 0) {
            return res.status(409).json({ 
                status: 'error', 
                message: `Conflict: Customer with phone number '${PhoneNumber}' already exists (Active record).` 
            });
        }


        // 4. เตรียมคำสั่ง SQL สำหรับการเพิ่มข้อมูล (รวม UpdatedAt และ IsActive)
        const insertQuery = `
            INSERT INTO Customers (
                CustomerName, 
                PhoneNumber, 
                Email, 
                ContactPerson, 
                Address,
                UpdatedAt, 
                IsActive
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const insertValues = [
            CustomerName, 
            PhoneNumber, 
            Email || null, 
            ContactPerson || null, 
            Address || null,
            currentTimestamp, // UpdatedAt
            isActiveStatus    // IsActive (1)
        ];

        // 5. ดำเนินการเพิ่มข้อมูล
        const [result] = await connection.execute(insertQuery, insertValues);

        // 6. ส่งข้อมูลที่สร้างใหม่กลับไป
        const newCustomerId = result.insertId;

        return res.status(201).json({ 
            status: 'success', 
            message: 'Customer created successfully.',
            data: {
                CustomerID: newCustomerId,
                CustomerName,
                PhoneNumber,
                Email,
                ContactPerson,
                Address,
                IsActive: isActiveStatus,
                UpdatedAt: currentTimestamp
            }
        });

    } catch (error) {
        // 7. จัดการข้อผิดพลาด
        console.error('Error creating new customer:', error);

        // จัดการข้อผิดพลาดที่เกิดจาก DB Uniqueness (เช่น Unique Index Error)
        if (error.code === 'ER_DUP_ENTRY') {
             return res.status(409).json({ 
                 status: 'error', 
                 message: 'Duplicate entry detected. Please check if CustomerName, Email, or PhoneNumber already exists.', 
                 error: error.message 
             });
        }
        
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to create new customer due to a server or database error.', 
            error: error.message 
        });
    } finally {
        // 8. ปล่อยการเชื่อมต่อกลับสู่ pool
        if (connection) {
            connection.release();
        }
    }
});



app.put('/api/customers/:id', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const customerId = req.params.id;
    // รับค่าทั้งหมดจาก body (ใช้ชื่อตัวแปรเดียวกับ JS Name ใน fieldMap)
    const updateData = req.body; 
    let connection;
    
    // 1. ตรวจสอบ Customer ID (Route Parameter Validation)
    const customerIdNum = parseInt(customerId, 10);
    if (!customerId || isNaN(customerIdNum) || customerIdNum <= 0) {
        return res.status(400).json({ status: 'error', message: 'Invalid Customer ID provided. Must be a positive integer.' });
    }

    // 2. สร้าง SQL Query แบบ Dynamic และทำการ Validation ในตัว
    const setClauses = [];
    const updateValues = [];

    // กำหนดชื่อฟิลด์ใน JavaScript (camelCase) และชื่อคอลัมน์ใน SQL (PascalCase)
    const fieldMap = {
        customerName: 'CustomerName',
        phoneNumber: 'PhoneNumber',
        email: 'Email',
        contactPerson: 'ContactPerson',
        address: 'Address'
    };

    // ตัวแปรสำหรับตรวจสอบ Uniqueness ในภายหลัง
    let checkUniqueness = { phoneNumber: null, email: null };

    // วนลูปตรวจสอบฟิลด์ที่ถูกส่งมาใน req.body
    for (const [jsName, sqlName] of Object.entries(fieldMap)) {
        // ตรวจสอบว่ามีคีย์นี้อยู่ใน body
        if (updateData.hasOwnProperty(jsName)) {
            let value = updateData[jsName];

            // 2.1 Sanitize และ Trim
            if (typeof value === 'string') {
                value = value.trim();
            }

            // 2.2 Dynamic Validation for each field
            switch (jsName) {
                case 'customerName':
                    if (value === null || value === '') {
                        return res.status(400).json({ status: 'error', message: 'CustomerName cannot be empty.' });
                    }
                    if (value.length > CUSTOMER_NAME_MAX_LENGTH) {
                        return res.status(400).json({ status: 'error', message: `CustomerName exceeds maximum length of ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
                    }
                    break;
                case 'phoneNumber':
                    if (value === null || value === '') {
                        return res.status(400).json({ status: 'error', message: 'PhoneNumber cannot be empty.' });
                    }
                    if (value.length > PHONE_MAX_LENGTH) {
                        return res.status(400).json({ status: 'error', message: `PhoneNumber exceeds maximum length of ${PHONE_MAX_LENGTH} characters.` });
                    }
                    if (!PHONE_REGEX.test(value)) {
                        return res.status(400).json({ status: 'error', message: 'Invalid phone number format.' });
                    }
                    checkUniqueness.phoneNumber = value;
                    break;
                case 'email':
                    if (value && value.length > CUSTOMER_NAME_MAX_LENGTH) {
                        return res.status(400).json({ status: 'error', message: `Email exceeds maximum length of ${CUSTOMER_NAME_MAX_LENGTH} characters.` });
                    }
                    if (value && !EMAIL_REGEX.test(value)) {
                        return res.status(400).json({ status: 'error', message: 'Invalid email format.' });
                    }
                    checkUniqueness.email = value;
                    // แปลงค่าว่างให้เป็น null สำหรับฐานข้อมูล
                    value = value || null; 
                    break;
                case 'contactPerson':
                    if (value && value.length > CONTACT_PERSON_MAX_LENGTH) {
                        return res.status(400).json({ status: 'error', message: `ContactPerson exceeds maximum length of ${CONTACT_PERSON_MAX_LENGTH} characters.` });
                    }
                    value = value || null;
                    break;
                case 'address':
                    if (value && value.length > ADDRESS_MAX_LENGTH) {
                        return res.status(400).json({ status: 'error', message: `Address exceeds maximum length of ${ADDRESS_MAX_LENGTH} characters.` });
                    }
                    value = value || null;
                    break;
            }
            
            // 2.3 เพิ่มเข้าใน SQL Clause (เฉพาะฟิลด์ที่ผ่าน Validation และมีค่า)
            setClauses.push(`${sqlName} = ?`);
            updateValues.push(value);
        }
    }

    // 3. ตรวจสอบว่ามีข้อมูลให้อัปเดตหรือไม่
    if (setClauses.length === 0) {
        return res.status(400).json({ 
            status: 'error', 
            message: 'No valid fields provided for update. Please send at least one field to modify.' 
        });
    }

    // เพิ่ม UpdatedAt ลงใน SET clause เสมอ
    const now = new Date();
    const currentTimestamp = now.toISOString().slice(0, 19).replace('T', ' ');
    setClauses.push(`UpdatedAt = ?`);
    updateValues.push(currentTimestamp);

    try {
        connection = await pool.getConnection();

        // 4. ตรวจสอบความซ้ำซ้อน (Uniqueness Check) (ยกเว้น ID ปัจจุบัน)
        if (checkUniqueness.email) {
            const [emailCheck] = await connection.execute(
                'SELECT CustomerID FROM Customers WHERE Email = ? AND IsActive = 1 AND CustomerID != ?', 
                [checkUniqueness.email, customerIdNum]
            );
            if (emailCheck.length > 0) {
                return res.status(409).json({ 
                    status: 'error', 
                    message: `Conflict: Email address '${checkUniqueness.email}' is already in use by another active customer.` 
                });
            }
        }
        
        if (checkUniqueness.phoneNumber) {
            const [phoneCheck] = await connection.execute(
                'SELECT CustomerID FROM Customers WHERE PhoneNumber = ? AND IsActive = 1 AND CustomerID != ?', 
                [checkUniqueness.phoneNumber, customerIdNum]
            );
            if (phoneCheck.length > 0) {
                return res.status(409).json({ 
                    status: 'error', 
                    message: `Conflict: Phone number '${checkUniqueness.phoneNumber}' is already in use by another active customer.` 
                });
            }
        }
        
        // 5. สร้างและดำเนินการคำสั่ง SQL 
        updateValues.push(customerIdNum); // ใช้ customerIdNum สำหรับ WHERE clause
        
        const updateQuery = `
            UPDATE Customers 
            SET 
                ${setClauses.join(', ')}
            WHERE 
                CustomerID = ?
        `;
        
        const [result] = await connection.execute(updateQuery, updateValues);

        // 6. ตรวจสอบและตอบกลับ
        if (result.affectedRows === 0) {
            // หากไม่มีแถวถูกอัปเดต ตรวจสอบว่า ID นั้นมีอยู่จริงหรือไม่
            const [check] = await connection.execute('SELECT CustomerID FROM Customers WHERE CustomerID = ?', [customerIdNum]);
            if (check.length === 0) {
                return res.status(404).json({ status: 'error', message: `Customer ID ${customerId} not found.` });
            }
             return res.status(200).json({ 
                status: 'success', 
                message: `Customer ID ${customerId} updated successfully. (No changes applied, data was identical).`,
                updatedFieldsCount: 0 
            });
        }

        return res.json({ 
            status: 'success', 
            message: `Customer ID ${customerId} updated successfully.`,
            updatedFieldsCount: setClauses.length - 1 // -1 เพราะ UpdatedAt ถูกนับรวม
        });

    } catch (error) {
        console.error(`Error updating customer ID ${customerId}:`, error);
        
        if (error.code === 'ER_DUP_ENTRY') {
             return res.status(409).json({ 
                 status: 'error', 
                 message: 'Duplicate entry detected (Uniqueness constraint violation). Please ensure CustomerName, Email, and PhoneNumber are unique.', 
                 error: error.message 
             });
        }
        
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to update customer data.', 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});


app.get('/api/users', authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const query = `
            SELECT 
                UserID, 
                Username, 
                UserRole, 
                IsActive, 
                FirstName, 
                LastName, 
                Email,
                LocationID
            FROM Users 
            ORDER BY UserID ASC
        `;
        const [rows] = await connection.execute(query);

        if (rows.length === 0) {
            return res.status(404).json({ status: 'success', message: 'No users found.', data: [] });
        }
        
        return res.json({ 
            status: 'success', 
            message: 'Successfully retrieved all user data.', 
            data: rows 
        });

    } catch (error) {
        console.error("Error fetching all users:", error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to retrieve user data.', 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});


// --------------------------------------------------------------------------------
// [2] GET - ดึงข้อมูลผู้ใช้ตาม UserID (Single User)
// --------------------------------------------------------------------------------
// อนุญาตให้ Admin หรือ User ที่เป็นเจ้าของ UserID นั้นเข้าถึงได้
app.get('/api/users/:id', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const userId = req.params.id;
    let connection;

    // 1. ตรวจสอบ User ID
    if (!userId || isNaN(parseInt(userId))) {
        return res.status(400).json({ status: 'error', message: 'Invalid User ID provided.' });
    }

    try {
        // 2. ตรวจสอบสิทธิ์การเข้าถึง (Authorization Check)
        // ถ้าผู้ใช้ไม่ใช่ Admin และ UserID ที่ร้องขอไม่ใช่ UserID ของตัวเอง ให้ปฏิเสธ
        const requestingUser = req.user; // ข้อมูลผู้ใช้จาก authenticateToken (สมมติว่ามี .userId และ .role)
        if (requestingUser.role !== 'Admin' && requestingUser.userId !== parseInt(userId)) {
            return res.status(403).json({ status: 'error', message: 'Access denied. You can only view your own profile unless you are an Admin.' });
        }

        connection = await pool.getConnection();

        const query = `
            SELECT 
                UserID, 
                Username, 
                UserRole, 
                IsActive, 
                FirstName, 
                LastName, 
                Email,
                LocationID
            FROM Users 
            WHERE UserID = ?
        `;
        const [rows] = await connection.execute(query, [userId]);

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: `User ID ${userId} not found.` });
        }
        
        return res.json({ 
            status: 'success', 
            message: `Successfully retrieved user ID ${userId}.`, 
            data: rows[0] // ดึงแค่แถวแรกออกมา
        });

    } catch (error) {
        console.error(`Error fetching user ID ${userId}:`, error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to retrieve user data.', 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});


app.post('/api/users', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    // 1. รับข้อมูลที่จำเป็นจาก Body
    let { 
        username, 
        password,
        userRole,
        firstName, 
        lastName, 
        email, 
    } = req.body;

    let connection;

    // --- Input Sanitization ---
    username = username ? username.trim() : null;
    password = password ? password.trim() : null;
    userRole = userRole ? userRole.trim() : null;
    firstName = firstName ? firstName.trim() : null;
    lastName = lastName ? lastName.trim() : null;
    email = email ? email.trim() : null;

    // --- 2. Comprehensive Validation ---
    // Mandatory Check
    if (!username || !password || !userRole || !firstName || !email) {
        return res.status(400).json({ 
            status: 'error', 
            message: 'Missing required fields: username, password, userRole, firstName, and email are mandatory.' 
        });
    }

    // Username Length Check
    if (username.length > USERNAME_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `Username cannot exceed ${USERNAME_MAX_LENGTH} characters.` });
    }

    // Password Strength Check
    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({ status: 'error', message: passwordError });
    }

    // First Name Length Check
    if (firstName.length > NAME_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `First Name cannot exceed ${NAME_MAX_LENGTH} characters.` });
    }

    // Last Name Length Check (Optional but check length if provided)
    if (lastName && lastName.length > NAME_MAX_LENGTH) {
        return res.status(400).json({ status: 'error', message: `Last Name cannot exceed ${NAME_MAX_LENGTH} characters.` });
    }

    // Email Format and Length Check
    if (email.length > EMAIL_MAX_LENGTH || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ status: 'error', message: 'Invalid or too long email format.' });
    }

    // User Role Check (Security Validation)
    if (!ALLOWED_USER_ROLES.includes(userRole)) {
        return res.status(400).json({ status: 'error', message: `Invalid user role. Allowed roles are: ${ALLOWED_USER_ROLES.join(', ')}.` });
    }
    
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction(); // เริ่ม Transaction

        // 3. ตรวจสอบ Username และ Email ซ้ำ (Uniqueness Check)
        // ตรวจสอบความซ้ำซ้อนในฐานข้อมูลก่อนการสร้าง
        const [duplicateCheck] = await connection.execute(
            'SELECT UserID, Username, Email FROM Users WHERE Username = ? OR Email = ?',
            [username, email]
        );

        if (duplicateCheck.length > 0) {
            let message = 'User creation failed: ';
            const isUsernameConflict = duplicateCheck.some(user => user.Username === username);
            const isEmailConflict = duplicateCheck.some(user => user.Email === email);

            if (isUsernameConflict) {
                message += 'Username already exists. ';
            }
            if (isEmailConflict) {
                message += 'Email already registered.';
            }

            await connection.rollback();
            return res.status(409).json({ status: 'error', message: message.trim() }); // 409 Conflict
        }
        
        // 4. เข้ารหัสรหัสผ่าน (Hash the password)
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 5. เตรียมข้อมูลสำหรับการบันทึก
        const isActive = req.body.isActive !== undefined ? req.body.isActive : 1;
        const otp = null;
        const otpCreatedAt = null;

        const insertQuery = `
            INSERT INTO Users 
            (Username, PasswordHash, UserRole, IsActive, FirstName, LastName, Email, OTP, OTPCreatedAt, LocationID)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const insertValues = [
            username,
            passwordHash,
            userRole,
            isActive,
            firstName,
            lastName || null,
            email,
            otp,
            otpCreatedAt,
            FIXED_LOCATION_ID // ใช้ค่า 2 ที่กำหนดไว้
        ];

        const [result] = await connection.execute(insertQuery, insertValues);
        const newUserId = result.insertId;

        await connection.commit(); // ยืนยันการเปลี่ยนแปลงทั้งหมด

        // 6. ตอบกลับด้วย UserID ที่ถูกสร้างขึ้นใหม่
        return res.status(201).json({ 
            status: 'success', 
            message: 'New user created successfully.', 
            data: { 
                userId: newUserId, 
                username: username, 
                email: email, 
                userRole: userRole,
                locationId: FIXED_LOCATION_ID // แสดง LocationID ที่ถูกบังคับใช้
            } 
        });

    } catch (error) {
        if (connection) {
            await connection.rollback(); // ยกเลิก Transaction หากเกิดข้อผิดพลาด
        }
        console.error("Error creating new user:", error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to create new user.', 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});


app.put('/api/users/:userId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let { userId } = req.params;
    const {
        username,
        password, // รหัสผ่านใหม่ (ถ้ามี)
        userRole,
        isActive,
        firstName,
        lastName,
        email
        // LocationID ถูกตัดออกไปแล้ว
    } = req.body;

    let connection;
    
    // --- 1. ID and Initial Validation ---
    // Make sure userId is a valid integer and not empty
    const userIdNum = parseInt(userId, 10);
    if (isNaN(userIdNum) || userIdNum <= 0) {
        return res.status(400).json({ status: 'error', message: 'Invalid User ID format.' });
    }
    userId = userIdNum; // ใช้ค่าที่เป็นตัวเลข

    // Input Sanitization and Basic Checks
    let cleanUsername = username ? username.trim() : username;
    let cleanEmail = email ? email.trim() : email;
    let cleanPassword = password ? password.trim() : password;
    let cleanUserRole = userRole ? userRole.trim() : userRole;
    let cleanFirstName = firstName ? firstName.trim() : firstName;
    let cleanLastName = lastName ? lastName.trim() : lastName;


    // 2. เตรียม Query สำหรับการอัปเดต (รองรับการอัปเดตแบบ Partial Update)
    const updateFields = [];
    const updateValues = [];

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // ตรวจสอบว่า UserID มีอยู่จริงหรือไม่ (ใช้ค่าที่เป็นตัวเลข)
        const [existingUser] = await connection.execute('SELECT UserID FROM Users WHERE UserID = ?', [userId]);

        if (existingUser.length === 0) {
            await connection.rollback();
            return res.status(404).json({ status: 'error', message: 'User not found.' });
        }
        
        // --- 3. Field-specific Validation and Conflict Check ---

        if (cleanUsername !== undefined && cleanUsername !== null) {
            if (cleanUsername.length === 0 || cleanUsername.length > USERNAME_MAX_LENGTH) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Username length must be between 1 and ${USERNAME_MAX_LENGTH} characters.` });
            }
            // ตรวจสอบ Username ซ้ำ (ยกเว้น Username ของตัวเอง)
            const [duplicateCheck] = await connection.execute(
                'SELECT UserID FROM Users WHERE Username = ? AND UserID <> ?', 
                [cleanUsername, userId]
            );
            if (duplicateCheck.length > 0) {
                await connection.rollback();
                return res.status(409).json({ status: 'error', message: 'Username already exists for another user.' });
            }
            updateFields.push('Username = ?');
            updateValues.push(cleanUsername);
        }

        if (cleanEmail !== undefined && cleanEmail !== null) {
            if (cleanEmail.length === 0 || cleanEmail.length > EMAIL_MAX_LENGTH || !EMAIL_REGEX.test(cleanEmail)) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: 'Invalid or too long email format.' });
            }
            // ตรวจสอบ Email ซ้ำ (ยกเว้น Email ของตัวเอง)
            const [duplicateCheck] = await connection.execute(
                'SELECT UserID FROM Users WHERE Email = ? AND UserID <> ?', 
                [cleanEmail, userId]
            );
            if (duplicateCheck.length > 0) {
                await connection.rollback();
                return res.status(409).json({ status: 'error', message: 'Email already registered for another user.' });
            }
            updateFields.push('Email = ?');
            updateValues.push(cleanEmail);
        }

        if (cleanPassword !== undefined && cleanPassword !== null && cleanPassword !== "") {
            // Password Strength Check
            const passwordError = validatePassword(cleanPassword);
            if (passwordError) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: passwordError });
            }
            // เข้ารหัสรหัสผ่านใหม่
            const passwordHash = await bcrypt.hash(cleanPassword, saltRounds);
            updateFields.push('PasswordHash = ?');
            updateValues.push(passwordHash);
        }

        if (cleanUserRole !== undefined && cleanUserRole !== null) {
            // User Role Check (Security Validation)
            if (!ALLOWED_USER_ROLES.includes(cleanUserRole)) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Invalid user role. Allowed roles are: ${ALLOWED_USER_ROLES.join(', ')}.` });
            }
            updateFields.push('UserRole = ?');
            updateValues.push(cleanUserRole);
        }

        if (isActive !== undefined) {
            // ต้องเป็น boolean หรือ 1/0 เท่านั้น
            const activeStatus = (typeof isActive === 'boolean') ? (isActive ? 1 : 0) : (parseInt(isActive) === 1 ? 1 : 0);
            updateFields.push('IsActive = ?');
            updateValues.push(activeStatus);
        }

        if (cleanFirstName !== undefined && cleanFirstName !== null) {
            if (cleanFirstName.length === 0 || cleanFirstName.length > NAME_MAX_LENGTH) {
                 await connection.rollback();
                return res.status(400).json({ status: 'error', message: `First Name length must be between 1 and ${NAME_MAX_LENGTH} characters.` });
            }
            updateFields.push('FirstName = ?');
            updateValues.push(cleanFirstName);
        }

        // LastName สามารถเป็น NULL ได้
        if (cleanLastName !== undefined) {
            // ถ้าส่งมาเป็น string ว่าง หรือยาวเกินไป
            if (cleanLastName && cleanLastName.length > NAME_MAX_LENGTH) {
                await connection.rollback();
                return res.status(400).json({ status: 'error', message: `Last Name cannot exceed ${NAME_MAX_LENGTH} characters.` });
            }
            
            // ถ้าส่ง string ว่างมา ให้บันทึกเป็น NULL
            const finalLastName = cleanLastName || null; 
            updateFields.push('LastName = ?');
            updateValues.push(finalLastName);
        }
        
        // --- 4. Final Execution ---
        if (updateFields.length === 0) {
            await connection.rollback();
            return res.status(400).json({ status: 'error', message: 'No fields provided for update.' });
        }

        // 5. สร้างและดำเนินการ Query
        const updateQuery = `UPDATE Users SET ${updateFields.join(', ')} WHERE UserID = ?`;
        updateValues.push(userId); // เพิ่ม userId เข้าไปในค่าสุดท้ายของ array

        const [result] = await connection.execute(updateQuery, updateValues);

        await connection.commit();

        if (result.affectedRows === 0) {
            return res.status(200).json({ 
                status: 'success', 
                message: 'User data updated successfully (or no changes were applied).',
                data: { userId: userId }
            });
        }

        // 6. ตอบกลับ
        return res.status(200).json({ 
            status: 'success', 
            message: 'User data updated successfully.',
            data: { userId: userId } 
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error("Error updating user:", error);
        return res.status(500).json({ 
            status: 'error', 
            message: 'Failed to update user data.', 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});

/**
 * Soft Deletes a User by setting their UserStatusID to 0 (Inactive).
 * Requires Admin role.
 * UserStatusID: 1 = Active, 0 = Inactive (Soft Deleted).
 */
app.delete('/api/users/:userId', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let { userId } = req.params;
    
    // --- 1. ID Validation ---
    const userIdNum = parseInt(userId, 10);
    if (isNaN(userIdNum) || userIdNum <= 0) {
        return res.status(400).json({ status: 'error', message: 'Invalid User ID format. ID must be a positive integer.' });
    }
    userId = userIdNum; // ใช้ค่าที่เป็นตัวเลข

    // --- 2. Self-Deletion Prevention ---
    // ดึง UserID ของผู้ที่ล็อกอินอยู่ (ใช้ userId หรือ uid จาก JWT Payload)
    const currentUserId = req.user.userId || req.user.uid || req.user.UserID; 
    
    // แปลง ID ปัจจุบันเป็น String เพื่อเทียบกับ Parameter ที่มาจาก URL (ซึ่งถูกแปลงเป็นตัวเลขแล้ว)
    if (String(userId) === String(currentUserId)) { 
        return res.status(403).json({ 
            status: 'error', 
            message: 'Forbidden. Administrators cannot soft delete their own account while logged in.' 
        });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        
        // 3. ตรวจสอบสถานะปัจจุบันของ User
        const [existingUser] = await connection.execute('SELECT IsActive FROM users WHERE UserID = ?', [userId]);

        if (existingUser.length === 0) {
            return res.status(404).json({ status: 'error', message: `User with ID ${userId} not found.` });
        }
        
        // ตรวจสอบค่าสถานะ (IsActive)
        const isActive = existingUser[0].IsActive;

        // สถานะ IsActive = 0 คือ Inactive (Soft Deleted)
        if (isActive === 0) {
            return res.status(200).json({ 
                status: 'success', 
                message: `User ID ${userId} is already inactive (IsActive = 0). No changes made.` 
            });
        }

        // 4. Soft Delete: อัปเดต IsActive เป็น 0 (Inactive) พร้อมบันทึก UpdatedAt
        const [result] = await connection.execute(
            'UPDATE users SET IsActive = 0, UpdatedAt = NOW() WHERE UserID = ?',
            [userId]
        );

        if (result.affectedRows === 0) {
            return res.status(500).json({ status: 'error', message: `Failed to update user ID ${userId}.` });
        }

        res.status(200).json({ 
            status: 'success', 
            message: `User ID ${userId} has been successfully deactivated (Soft Deleted).`
        });

    } catch (error) {
        console.error(`--- CRITICAL ERROR ON USER DELETE ENDPOINT ---`);
        console.error(`MySQL Error Message:`, error.message);
        
        res.status(500).json({ 
            status: 'error', 
            message: 'Database operation failed. Check server logs for the detailed error message.' 
        });
    } finally {
        if (connection) connection.release();
    }
});



/**
 * Soft Deletes a Customer by setting their IsActive flag to 0 (Inactive).
 * IsActive: 1=Active, 0=Inactive (Soft Deleted).
 */
app.delete('/api/customers/:customerId', authenticateToken, checkRole(["Admin", "Staff"]), async (req, res) => {
    let { customerId } = req.params;
    
    // --- 1. ID Validation ---
    const customerIdNum = parseInt(customerId, 10);
    if (isNaN(customerIdNum) || customerIdNum <= 0) {
        return res.status(400).json({ status: 'error', message: 'Invalid Customer ID format. ID must be a positive integer.' });
    }
    customerId = customerIdNum; // ใช้ค่าที่เป็นตัวเลข
    
    let connection;
    try {
        connection = await pool.getConnection();

        // 2. ตรวจสอบสถานะปัจจุบันของ Customer
        const [existingCustomer] = await connection.execute('SELECT CustomerID, IsActive FROM customers WHERE CustomerID = ?', [customerId]);

        if (existingCustomer.length === 0) {
            return res.status(404).json({ status: 'error', message: `Customer with ID ${customerId} not found.` });
        }

        const isActiveStatus = existingCustomer[0].IsActive;

        // สถานะ IsActive = 0 คือ Inactive (Soft Deleted)
        if (isActiveStatus === 0) {
            return res.status(200).json({ 
                status: 'success', 
                message: `Customer ID ${customerId} is already inactive (IsActive = 0). No changes made.` 
            });
        }

        // 3. Soft Delete: อัปเดต IsActive เป็น 0 (Inactive) พร้อมบันทึก UpdatedAt
        const [result] = await connection.execute(
            'UPDATE customers SET IsActive = 0, UpdatedAt = NOW() WHERE CustomerID = ?', 
            [customerId]
        );

        if (result.affectedRows === 0) {
            return res.status(500).json({ status: 'error', message: `Failed to update customer ID ${customerId}.` });
        }

        res.status(200).json({ 
            status: 'success', 
            message: `Customer ID ${customerId} has been successfully deactivated (Soft Deleted).`
        });

    } catch (error) {
        // Log ข้อความ Error ที่มาจาก Database ชัดเจน
        console.error(`Error soft deleting customer ID ${customerId}:`, error.message);
        res.status(500).json({ status: 'error', message: 'Database operation failed. Check server logs for details.' });
    } finally {
        if (connection) connection.release();
    }
});




// Table and Column Configuration 
const ORDERS_TABLE_NAME = 'salesorders';          // ตารางหลักของบิลขาย (มี SaleOrderID, OrderDate, Status, TotalAmount)
const ITEMS_TABLE_NAME = 'salesorderitems';       // ตารางรายละเอียดสินค้าในบิล (มี QuantitySold, UnitPrice)
const PRODUCTS_TABLE_NAME = 'products';           // ตารางสินค้า (สำหรับดึง ProductName)
const VARIANTS_TABLE_NAME = 'productvariants';    // ตาราง Product Variants (สำหรับดึงราคาทุน)

const CANCEL_COLUMN = 'Status';                   // ชื่อคอลัมน์สถานะ
const CANCEL_VALUE = 'Cancelled';                 // ค่าในคอลัมน์ Status ที่หมายถึง 'ยกเลิก'

const VARIANT_ID_COLUMN_IN_SOI = 'VariantID'; 
const COST_COLUMN_IN_PV = 'CostPrice';              
const PRODUCT_ID_COLUMN_IN_PV = 'ProductID'; 


// ====================================================================
// [SECTION 1] DATE HELPER FUNCTIONS
// ====================================================================

/**
 * คำนวณวันที่เริ่มต้นและสิ้นสุดของเดือนที่กำหนด
 * @param {string} yearMonth - เดือนที่ต้องการในรูปแบบ YYYY-MM (เช่น '2025-09')
 * @returns {{startDate: string, endDate: string} | null} ช่วงวันที่ในรูปแบบ YYYY-MM-DD
 */
const getMonthRangeFromYearMonth = (yearMonth) => {
    if (!/^\d{4}-\d{2}$/.test(yearMonth)) { return null; }
    
    const [year, month] = yearMonth.split('-').map(Number);
    // สร้าง Date Object ใน Local Timezone
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0); 

    if (firstDay.getFullYear() !== year || firstDay.getMonth() !== month - 1) { return null; }

    const format = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    return {
        startDate: format(firstDay),
        endDate: format(lastDay)
    };
};

/**
 * คำนวณวันที่เริ่มต้นและสิ้นสุดของปีที่กำหนด
 * @param {string} year - ปีที่ต้องการในรูปแบบ YYYY (เช่น '2025')
 * @returns {{startDate: string, endDate: string} | null} ช่วงวันที่ในรูปแบบ YYYY-MM-DD
 */
const getTargetYearRange = (year) => {
    if (!/^\d{4}$/i.test(year)) { return null; }
    const yearNum = parseInt(year, 10);

    if (isNaN(yearNum)) { return null; }

    return {
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`
    };
};

/**
 * สร้างเงื่อนไข WHERE และค่าสำหรับ Query สำหรับช่วงวันที่
 * @param {string} [startDate=null] - วันที่เริ่มต้นในรูปแบบ YYYY-MM-DD
 * @param {string} [endDate=null] - วันที่สิ้นสุดในรูปแบบ YYYY-MM-DD
 * @param {string} dateColumn - ชื่อคอลัมน์วันที่ (เช่น 'OrderDate' หรือ 'so.OrderDate')
 * @returns {{conditions: string[], values: any[]}}
 */
const createDateRangeConditions = (startDate, endDate, dateColumn) => {
    const conditions = [];
    const values = [];

    if (startDate && endDate) {
        // ใช้เงื่อนไข: วันที่ต้อง >= วันที่เริ่มต้น (00:00:00)
        conditions.push(`${dateColumn} >= ?`);
        // YYYY-MM-DD 00:00:00 เพื่อรวมรายการที่เวลาเริ่มต้นวันพอดี
        values.push(`${startDate} 00:00:00`); 
        
        // คำนวณวันที่สิ้นสุด + 1 วัน (เวลา 00:00:00 ของวันถัดไป)
        const endDay = new Date(endDate);
        // เพิ่ม 1 วัน
        endDay.setDate(endDay.getDate() + 1); 
        // แปลง Date Object เป็น String YYYY-MM-DD เพื่อใช้เป็น Upper Bound
        // ใช้ substring(0, 10) เพื่อให้ได้ YYYY-MM-DD ที่แน่นอน
        const nextDayString = endDay.toISOString().substring(0, 10); 

        // ใช้เงื่อนไข: วันที่ต้อง < วันที่ถัดไป (00:00:00)
        conditions.push(`${dateColumn} < ?`);
        // YYYY-MM-DD 00:00:00 ของวันถัดไป
        values.push(`${nextDayString} 00:00:00`); 
    }
    return { conditions, values };
};


// ====================================================================
// [SECTION 2] CORE DB FETCHERS (Business Logic)
// ====================================================================

/**
 * 2.1. ดึงรายงานยอดขายแบบสรุป (Summary Report) ตามกลุ่มวันที่
 * ปรับปรุง: เพิ่ม SUM(TotalCost) และ SUM(TotalProfit)
 */
const fetchSummaryReport = async (dateGroupFormat, alias, startDate = null, endDate = null, categoryId = null) => {
    let connection;
    try {
        if (typeof pool === 'undefined' || !pool) {
            throw new Error("Database pool is not initialized.");
        }
        
        connection = await pool.getConnection();

        // กรอง: สถานะต้องไม่เท่ากับ 'Cancelled'
        let conditions = [`so.${CANCEL_COLUMN} != ?`]; 
        let queryValues = [CANCEL_VALUE];
        
        // สร้างเงื่อนไขช่วงวันที่แบบครอบคลุมเวลา
        const dateRange = createDateRangeConditions(startDate, endDate, 'so.OrderDate');
        conditions.push(...dateRange.conditions);
        queryValues.push(...dateRange.values);

        if (categoryId) {
            conditions.push(`p.CategoryID = ?`); // กรองด้วย CategoryID
            queryValues.push(categoryId);
        }
        
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';


        // *** การแก้ไขหลัก: ทำการ JOIN และ SUM ยอดขาย, ต้นทุน, กำไร ในระดับบิล/กลุ่มวันที่ ***
        const reportQuery = `
SELECT
    DATE_FORMAT(so.OrderDate, '${dateGroupFormat}') AS ${alias},
    -- ยอดขายรวม (จากราคารวมในบิล salesorders)
    SUM(so.TotalAmount) AS TotalSales, 
    -- ต้นทุนรวม (SUM ของ (QuantitySold * CostPrice) จาก items)
    SUM(soi.QuantitySold * pv.${COST_COLUMN_IN_PV}) AS TotalCost,
    -- กำไรขั้นต้นรวม (SUM ของ ((UnitPrice - CostPrice) * QuantitySold) จาก items)
    SUM((soi.UnitPrice - pv.${COST_COLUMN_IN_PV}) * soi.QuantitySold) AS TotalProfit,
    COUNT(DISTINCT so.SaleOrderID) AS TotalOrders 
FROM ${ORDERS_TABLE_NAME} AS so
-- JOIN กับตาราง Items เพื่อให้เข้าถึง CostPrice ได้
JOIN ${ITEMS_TABLE_NAME} AS soi ON so.SaleOrderID = soi.SaleOrderID
JOIN ${VARIANTS_TABLE_NAME} AS pv ON soi.${VARIANT_ID_COLUMN_IN_SOI} = pv.VariantID 
JOIN ${PRODUCTS_TABLE_NAME} AS p ON pv.${PRODUCT_ID_COLUMN_IN_PV} = p.ProductID
${whereClause}
GROUP BY ${alias}
ORDER BY ${alias} DESC
`;

        const [rows] = await connection.execute(reportQuery, queryValues);
        return rows;

    } catch (error) {
        throw new Error(`Database error in summary report generation: ${error.message}`);
    } finally {
        if (connection) connection.release();
    }
};

/**
 * 2.2. ดึงรายงานยอดขายแบบเจาะลึกถึงระดับสินค้า (Detailed Line Items)
 * ปรับปรุง: ไม่ต้องทำ เพราะ Query เดิมคำนวณ Cost/Profit ในระดับ item ไว้อยู่แล้ว
 */
const fetchDetailedSalesReport = async (startDate = null, endDate = null, categoryId = null) => {
    let connection;
    try {
        if (typeof pool === 'undefined' || !pool) {
            throw new Error("Database pool is not initialized.");
        }
        
        connection = await pool.getConnection();

        // กรอง: สถานะต้องไม่เท่ากับ 'Cancelled'
        let conditions = [`so.${CANCEL_COLUMN} != ?`]; 
        let queryValues = [CANCEL_VALUE];
        
        // สร้างเงื่อนไขช่วงวันที่แบบครอบคลุมเวลา
        const dateRange = createDateRangeConditions(startDate, endDate, 'so.OrderDate');
        conditions.push(...dateRange.conditions);
        queryValues.push(...dateRange.values);
        if (categoryId) {
            conditions.push(`p.CategoryID = ?`); // กรองด้วย CategoryID
            queryValues.push(categoryId);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const detailedQuery = `
SELECT
    so.SaleOrderID,
    so.OrderDate, 
    p.ProductName,
    soi.QuantitySold,                      
    
    pv.${COST_COLUMN_IN_PV} AS UnitCostPrice,               
    
    soi.UnitPrice AS UnitSellingPrice,          
    
    (soi.QuantitySold * pv.${COST_COLUMN_IN_PV}) AS TotalCost,          
    
    (soi.QuantitySold * soi.UnitPrice) AS TotalSales,       
    
    ((soi.UnitPrice - pv.${COST_COLUMN_IN_PV}) * soi.QuantitySold) AS Profit 
    
FROM
    ${ORDERS_TABLE_NAME} AS so
JOIN
    ${ITEMS_TABLE_NAME} AS soi ON so.SaleOrderID = soi.SaleOrderID
JOIN
    ${VARIANTS_TABLE_NAME} AS pv ON soi.${VARIANT_ID_COLUMN_IN_SOI} = pv.VariantID 
JOIN
    ${PRODUCTS_TABLE_NAME} AS p ON pv.${PRODUCT_ID_COLUMN_IN_PV} = p.ProductID 
${whereClause}
ORDER BY
    so.OrderDate DESC, so.SaleOrderID ASC;
`;

        const [rows] = await connection.execute(detailedQuery, queryValues);
        return rows;

    } catch (error) {
        // รายงาน Error ที่มาจาก SQL โดยตรง
        console.error("SQL Error in fetchDetailedSalesReport:", error);
        throw new Error(`Database error in detailed report generation: ${error.message}`);
    } finally {
        if (connection) connection.release();
    }
};

/**
 * 2.3. Helper Function สำหรับผสานข้อมูลละเอียดเข้ากับข้อมูลสรุป
 */
const mergeReports = (summaryData, detailedData, summaryKey, dateKeyFormatter) => {
    // 1. จัดกลุ่มข้อมูลละเอียดด้วย Key (เช่น วันที่, เดือน, ปี)
    const detailedMap = detailedData.reduce((acc, item) => {
        
        // OrderDate จะเป็น String เช่น '2025-09-23 00:00:00'
        const dateString = item.OrderDate;
        
        // ใช้ substring() เพื่อแยก Date Key ที่ต้องการ (เช่น YYYY-MM-DD, YYYY-MM, YYYY)
        const dateKey = dateKeyFormatter(dateString); 
        
        if (!acc[dateKey]) {
            acc[dateKey] = [];
        }
         acc[dateKey].push(item);
        return acc;
    }, {});

    // 2. ผสานข้อมูลละเอียดเข้ากับข้อมูลสรุป
    const mergedData = summaryData.map(summaryItem => {
        const key = summaryItem[summaryKey];
        const detailedItems = detailedMap[key] || [];

        return {
            ...summaryItem,
            DetailedItems: detailedItems // ใส่รายละเอียดสินค้าที่ถูกกรองตามกลุ่มวันที่
        };
    });

    return mergedData;
};


// ====================================================================
// [SECTION 3] EXPRESS API ROUTES (Updated to include Detailed Items)
// ====================================================================

// [1] GET /api/reports/sales/daily - รายงานยอดขายรายวัน (พร้อมรายละเอียดสินค้า)
app.get('/api/reports/sales/daily', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const { startDate, endDate, categoryId } = req.query;
    const alias = 'ReportDate';

    try {
        // 1. ดึงข้อมูลสรุปรายวัน (ตอนนี้มี TotalCost และ TotalProfit แล้ว)
        const summaryData = await fetchSummaryReport('%Y-%m-%d', alias, startDate, endDate, categoryId);
        // 2. ดึงข้อมูลรายละเอียดทั้งหมด
        const detailedData = await fetchDetailedSalesReport(startDate, endDate, categoryId);
        
        // 3. ผสานข้อมูล (ใช้ YYYY-MM-DD เป็น Key สำหรับรายวัน)
        const mergedData = mergeReports(
            summaryData, 
            detailedData, 
            alias, 
            // ตัดส่วนวันที่จาก 'YYYY-MM-DD HH:MM:SS' ให้เหลือ 'YYYY-MM-DD' (10 ตัวอักษร)
            (dateStr) => dateStr.substring(0, 10) 
        );
        
        res.status(200).json({ 
            status: 'success', 
            message: 'Daily sales report retrieved successfully. (Now includes TotalSales, TotalCost, and TotalProfit at the summary level)',
            reportType: 'Daily (Detailed)',
            data: mergedData 
        });
    } catch (error) {
        console.error("Error fetching daily sales report:", error.message);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// [2] GET /api/reports/sales/monthly - รายงานยอดขายรายเดือน (พร้อมรายละเอียดสินค้า)
app.get('/api/reports/sales/monthly', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let { startDate, endDate, targetMonth, categoryId } = req.query;
    const alias = 'ReportMonth';
    let message = 'Monthly sales report retrieved successfully. (Now includes TotalSales, TotalCost, and TotalProfit at the summary level)';

    if (targetMonth) {
        const dateRange = getMonthRangeFromYearMonth(targetMonth);
        if (dateRange) {
            startDate = dateRange.startDate; 
            endDate = dateRange.endDate; 
            message = `Monthly sales report for ${targetMonth} retrieved successfully. (Now includes TotalSales, TotalCost, and TotalProfit at the summary level)`;
        } else {
            return res.status(400).json({ status: 'error', message: 'Invalid targetMonth format. Please use YYYY-MM (e.g., 2024-09).' });
        }
    }

    try {
        // 1. ดึงข้อมูลสรุปรายเดือน
        const summaryData = await fetchSummaryReport('%Y-%m', alias, startDate, endDate, categoryId);
        // 2. ดึงข้อมูลรายละเอียดทั้งหมด
        const detailedData = await fetchDetailedSalesReport(startDate, endDate, categoryId);
        
        // 3. ผสานข้อมูล (ใช้ YYYY-MM เป็น Key สำหรับรายเดือน)
        const mergedData = mergeReports(
            summaryData, 
            detailedData, 
            alias, 
            // ตัดส่วนเดือนจาก 'YYYY-MM-DD HH:MM:SS' ให้เหลือ 'YYYY-MM' (7 ตัวอักษร)
            (dateStr) => dateStr.substring(0, 7) 
        );
        
        res.status(200).json({ 
            status: 'success', 
            message: message,
            reportType: 'Monthly (Detailed)',
            data: mergedData 
        });
    } catch (error) {
        console.error("Error fetching monthly sales report:", error.message);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// [3] GET /api/reports/sales/annual - รายงานยอดขายรายปี (พร้อมรายละเอียดสินค้า)
app.get('/api/reports/sales/annual', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let { startDate, endDate, targetYear, categoryId } = req.query;
    const alias = 'ReportYear';
    let message = 'Annual sales report retrieved successfully. (Now includes TotalSales, TotalCost, and TotalProfit at the summary level)';

    if (targetYear) {
        const dateRange = getTargetYearRange(targetYear);
        if (dateRange) {
            startDate = dateRange.startDate; 
            endDate = dateRange.endDate; 
            message = `Annual sales report for ${targetYear} retrieved successfully. (Now includes TotalSales, TotalCost, and TotalProfit at the summary level)`;
        } else {
            return res.status(400).json({ status: 'error', message: 'Invalid targetYear format. Please use YYYY (e.g., 2024).' });
        }
    }

    try {
        // 1. ดึงข้อมูลสรุปรายปี
        const summaryData = await fetchSummaryReport('%Y', alias, startDate, endDate, categoryId);
        // 2. ดึงข้อมูลรายละเอียดทั้งหมด
        const detailedData = await fetchDetailedSalesReport(startDate, endDate, categoryId);

        // 3. ผสานข้อมูล (ใช้ YYYY เป็น Key สำหรับรายปี)
        const mergedData = mergeReports(
            summaryData, 
            detailedData, 
            alias, 
            // ตัดส่วนปีจาก 'YYYY-MM-DD HH:MM:SS' ให้เหลือ 'YYYY' (4 ตัวอักษร)
            (dateStr) => dateStr.substring(0, 4) 
        );
        
        res.status(200).json({ 
            status: 'success', 
            message: message,
            reportType: 'Annual (Detailed)',
            data: mergedData 
        });
    } catch (error) {
        console.error("Error fetching annual sales report:", error.message);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// ***************************************************************
// [4] GET /api/reports/profitability/category - NEW: กำไรตามหมวดหมู่ startDate=2025-01-01&endDate=2025-09-30 ใส่วันที่ด้วย
// ***************************************************************
app.get('/api/reports/profitability/category', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const { startDate, endDate } = req.query; 

    // ตรวจสอบพารามิเตอร์วันที่
    if (!startDate || !endDate) {
        return res.status(400).json({ status: 'error', message: 'Please provide both startDate and endDate query parameters (YYYY-MM-DD).' });
    }

    const connection = await pool.getConnection();
    try {
        const query = `
            SELECT 
                c.CategoryName,
                COALESCE(SUM(od.QuantitySold * od.UnitPrice), 0) AS TotalRevenue,
                -- Total Cost: (QuantitySold * CostPrice)
                COALESCE(SUM(od.QuantitySold * pv.CostPrice), 0) AS TotalCost,
                -- Total Profit: TotalRevenue - TotalCost
                (COALESCE(SUM(od.QuantitySold * od.UnitPrice), 0) - COALESCE(SUM(od.QuantitySold * pv.CostPrice), 0)) AS TotalProfit,
                -- Profit Margin Percentage: (TotalProfit / TotalRevenue) * 100
                (
                    (COALESCE(SUM(od.QuantitySold * od.UnitPrice), 0) - COALESCE(SUM(od.QuantitySold * pv.CostPrice), 0)) / 
                    NULLIF(COALESCE(SUM(od.QuantitySold * od.UnitPrice), 0), 0)
                ) * 100 AS ProfitMarginPercentage
            FROM salesorderitems od
            JOIN salesorders o ON od.SaleOrderID = o.SaleOrderID
            JOIN productvariants pv ON od.VariantID = pv.VariantID
            JOIN products p ON pv.ProductID = p.ProductID
            JOIN categories c ON p.CategoryID = c.CategoryID
            WHERE o.OrderDate >= ? AND o.OrderDate <= ?
            GROUP BY c.CategoryName
            ORDER BY TotalProfit DESC;
        `;
        const [rows] = await connection.execute(query, [startDate, endDate]); 

        res.status(200).json({ 
            status: 'success', 
            message: `Profitability breakdown by Category retrieved successfully for period ${startDate} to ${endDate}.`,
            reportType: 'Profitability by Category',
            data: rows
        });

    } catch (error) {
        console.error("Error fetching profitability report:", error.message);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    } finally {
        // connection.release();
    }
});


// 5. GET /api/reports/inventory/valuation - รายงานมูลค่าสินค้าคงคลังและกำไร
app.get('/api/reports/inventory/valuation', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const query = `
            -- รายงานมูลค่าสินค้าคงคลังรวมสต็อกทุก Location
            SELECT 
                p.ProductName,
                pv.SKU,
                pv.CostPrice AS LatestCostPrice,
                pv.SalePrice, -- ใช้ SalePrice
                SUM(i.QuantityOnHand) AS TotalQuantity, -- จำนวนรวมสินค้าแต่ละตัว
                
                -- ทุนรวม (Total Cost Value)
                SUM(i.QuantityOnHand * pv.CostPrice) AS TotalCostValue, 
                
                -- รายได้ที่เป็นไปได้ (Potential Revenue)
                SUM(i.QuantityOnHand * pv.SalePrice) AS PotentialRevenue, 
                
                -- กำไรขั้นต้นที่เป็นไปได้ (Potential Gross Profit)
                SUM(i.QuantityOnHand * (pv.SalePrice - pv.CostPrice)) AS PotentialGrossProfit 
                
            FROM inventory i
            JOIN productvariants pv ON i.VariantID = pv.VariantID
            JOIN products p ON pv.ProductID = p.ProductID
            GROUP BY pv.VariantID, p.ProductName, pv.SKU, pv.CostPrice, pv.SalePrice
            HAVING TotalQuantity > 0 
            ORDER BY PotentialGrossProfit DESC;
        `;
        const [rows] = await connection.execute(query); 

        // คำนวณยอดรวมทั้งหมด (Overall Summary)
        const overallSummary = rows.reduce((acc, row) => {
            // ใช้ parseFloat เพื่อให้แน่ใจว่าการคำนวณเป็นตัวเลข
            acc.TotalQuantity += parseFloat(row.TotalQuantity || 0);
            acc.TotalCostValue += parseFloat(row.TotalCostValue || 0);
            acc.PotentialRevenue += parseFloat(row.PotentialRevenue || 0);
            acc.PotentialGrossProfit += parseFloat(row.PotentialGrossProfit || 0);
            return acc;
        }, {
            TotalQuantity: 0,
            TotalCostValue: 0,
            PotentialRevenue: 0,
            PotentialGrossProfit: 0
        });

        res.status(200).json({ 
            status: 'success', 
            message: 'Inventory Valuation and Potential Profit Report retrieved successfully (Using SalePrice).',
            reportType: 'Inventory Valuation by SKU',
            data: rows, // ข้อมูลของสินค้าแต่ละตัว
            summary: overallSummary // ข้อมูลรวมทั้งหมด
        });

    } catch (error) {
        console.error("Error fetching inventory valuation report:", error.message);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
});



// ***************อย่าพึ่งเอาไปทำ**********************
// เสตติ้งสำหรับ Dashboard API

/**
 * คำนวณช่วงวันที่ตั้งแต่ต้นปีจนถึงวันนี้ (YTD - Year To Date)
 * @returns {{startDate: string, endDate: string}} ช่วงวันที่ในรูปแบบ YYYY-MM-DD
 */
const getCurrentYearToDateRange = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const startDate = `${currentYear}-01-01`;

    // ใช้ toISOString().slice(0, 10) เพื่อให้ได้ YYYY-MM-DD (วันปัจจุบัน)
    const endDate = today.toISOString().slice(0, 10); 

    return { startDate, endDate };
};


/**
 * คำนวณช่วงวันที่สำหรับ 12 เดือนที่ผ่านมา
 * (ยังคงรูปแบบเดิมที่คืนค่าเป็น YYYY-MM-DD HH:MM:SS เพื่อความเข้ากันได้กับ Query เดิมของ Trend)
 * @returns {object} { startDate: 'YYYY-MM-DD 00:00:00', endDate: 'YYYY-MM-DD 23:59:59' }
 */
const getLast12MonthsRange = () => {
    const today = new Date();
    const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0); // สิ้นเดือนปัจจุบัน
    const startDate = new Date(today.getFullYear(), today.getMonth() - 11, 1); // วันที่ 1 ของเดือน 12 เดือนที่แล้ว

    const format = (date) => date.toISOString().slice(0, 10);

    return {
        startDate: `${format(startDate)} 00:00:00`,
        endDate: `${format(endDate)} 23:59:59`
    };
};

// =================================================================
// 4. API Endpoints for Dashboard
// =================================================================

// -----------------------------------------------------------------
// ENDPOINT 1: /api/dashboard/kpi - ดึงตัวเลข KPI หลัก (อัปเดตใช้ Date Helpers ใหม่) KPI Card Grid
// -----------------------------------------------------------------

app.get('/api/dashboard/kpi', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        // 1. กำหนดช่วงวันที่ YTD (ใช้ YYYY-MM-DD เท่านั้น)
        const { startDate, endDate } = getCurrentYearToDateRange(); 
        
        // 2. สร้างเงื่อนไข WHERE และ Values สำหรับ Query
        const dateRange = createDateRangeConditions(startDate, endDate, 'o.OrderDate');
        const dateWhere = dateRange.conditions.join(' AND '); 
        const dateValues = dateRange.values;

        // 1. Query Total Revenue and Gross Profit (YTD)
        const [salesData] = await connection.execute(`
    SELECT 
        COALESCE(SUM(o.TotalAmount), 0) AS TotalRevenue,
        -- Gross Profit: คำนวณจากผลรวมของ (จำนวนที่ขาย * (ราคาขายต่อหน่วย - ต้นทุน))
        COALESCE(SUM(od.QuantitySold * (od.UnitPrice - pv.CostPrice)), 0) AS GrossProfit
        
    FROM salesorders o
    JOIN salesorderitems od ON o.SaleOrderID = od.SaleOrderID
    -- ใช้ VariantID ในการเชื่อมต่อกับ productvariants
    JOIN productvariants pv ON od.VariantID = pv.VariantID
    WHERE ${dateWhere}
`, dateValues);

        // 2. Query Inventory Value (Current Stock Cost)
        // **แก้ไข: ใช้ pv.VariantID และ i.VariantID ในการ JOIN**
        const [inventoryValueData] = await connection.execute(`
            SELECT 
                -- คำนวณมูลค่าคงคลังรวม: (QuantityOnHand * CostPrice)
                COALESCE(SUM(i.QuantityOnHand * pv.CostPrice), 0) AS InventoryValue
            FROM productvariants pv
            -- เชื่อมต่อกับตาราง inventory เพื่อดึง QuantityOnHand
            JOIN inventory i ON pv.VariantID = i.VariantID;
        `);
        
        // 3. Query Low Stock Count (QuantityOnHand <= ReorderPoint)
        // **แก้ไข: ใช้ pv.VariantID และ i.VariantID ในการ JOIN**
        const [lowStockCountData] = await connection.execute(`
            SELECT 
                -- นับจำนวน Variant ที่มี TotalStock (รวมทุก Location) ต่ำกว่า ReorderPoint
                COUNT(t1.VariantID) AS LowStockCount
            FROM (
                SELECT 
                    pv.VariantID, 
                    pv.ReorderPoint,
                    -- รวมสต็อกทั้งหมดของ Variant นั้นๆ จากตาราง inventory
                    COALESCE(SUM(i.QuantityOnHand), 0) AS TotalStock
                FROM productvariants pv
                -- เชื่อมต่อกับตาราง inventory
                JOIN inventory i ON pv.VariantID = i.VariantID
                GROUP BY pv.VariantID, pv.ReorderPoint
            ) t1
            WHERE t1.TotalStock <= t1.ReorderPoint;
        `);
        
        const responseData = {
            TotalRevenue: salesData[0].TotalRevenue,
            GrossProfit: salesData[0].GrossProfit,
            InventoryValue: inventoryValueData[0].InventoryValue,
            LowStockCount: lowStockCountData[0].LowStockCount
        };

        res.status(200).json({ 
            status: 'success', 
            message: `Key Performance Indicators (KPIs) retrieved successfully (YTD: ${startDate} to ${endDate}).`,
            data: responseData 
        });

    } catch (error) {
        console.error("Error fetching KPIs:", error.message);
        res.status(500).json({ status: 'error', message: error.message });
    } finally {
        connection.release();
    }
});

// -----------------------------------------------------------------
// ENDPOINT 3: /api/dashboard/top-products - กราฟ Top 5 สินค้าขายดี
// -----------------------------------------------------------------
app.get('/api/dashboard/top-products', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        // ไม่ต้องใช้ JS ในการคำนวณ 30 วันอีกต่อไป
        const query = `
            SELECT 
                p.ProductID,
                p.ProductName,
                COALESCE(SUM(od.QuantitySold), 0) AS TotalQuantitySold,
                COALESCE(SUM(od.QuantitySold * od.UnitPrice), 0) AS TotalRevenue
            FROM salesorderitems od
            JOIN salesorders o ON od.SaleOrderID = o.SaleOrderID
            JOIN productvariants pv ON od.VariantID = pv.VariantID
            JOIN products p ON pv.ProductID = p.ProductID
            -- ใช้ฟังก์ชัน DATE_SUB ของ MySQL เพื่อคำนวณ 30 วันย้อนหลังอย่างถูกต้อง
            WHERE o.OrderDate >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) 
            GROUP BY p.ProductID, p.ProductName
            ORDER BY TotalQuantitySold DESC
            LIMIT 10;
        `;
        // ไม่ต้องใช้ dateValues เพราะ Query ไม่ได้ใช้ placeholder (?)
        const [rows] = await connection.execute(query); 

        res.status(200).json({ 
            status: 'success', 
            message: `Top 5 Selling Products retrieved successfully (Last 30 Days).`,
            data: rows
        });

    } catch (error) {
        // *******************************************************************
        // สำคัญมาก: เราจะส่งข้อความผิดพลาดที่แท้จริงจาก MySQL กลับไปใน message
        // เพื่อระบุปัญหาที่แน่นอน
        // *******************************************************************
        console.error("Critical MySQL Error fetching top products:", error.message);
        res.status(500).json({ 
            status: 'error', 
            // ให้คุณดูข้อความนี้! มันคือข้อความผิดพลาดจากฐานข้อมูลของคุณโดยตรง
            message: error.message 
        });
    } finally {
        // connection.release();
    }
});


// -----------------------------------------------------------------
// ENDPOINT 4: /api/dashboard/stock-flow - กราฟแสดงการไหลเข้า-ออกของสินค้า (Inflow vs. Outflow)
// -----------------------------------------------------------------
app.get('/api/dashboard/stock-flow', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const connection = await pool.getConnection();
    try { 
        const { startDate, endDate } = getLast12MonthsRange();

        // 1. Stock Outflow (สินค้าขายออก) - มาจากตาราง salesorders/salesorderitems
        const [outflow] = await connection.execute(`
            SELECT
                DATE_FORMAT(o.OrderDate, '%Y-%m') AS ReportMonth,
                COALESCE(SUM(od.QuantitySold), 0) AS OutflowQuantity
            FROM salesorders o
            JOIN salesorderitems od ON o.SaleOrderID = od.SaleOrderID
            WHERE o.OrderDate BETWEEN ? AND ?
            GROUP BY ReportMonth
        `, [startDate, endDate]);
        
        // 2. Stock Inflow (สินค้าซื้อเข้า) - มาจากตาราง purchaseorders/purchaseorderitems
        // *** ใช้ poi.ReceivedQuantity เพื่อสะท้อนการเพิ่มสต็อกจริง ***
        const [inflow] = await connection.execute(`
            SELECT
                DATE_FORMAT(po.OrderDate, '%Y-%m') AS ReportMonth,   
                COALESCE(SUM(poi.ReceivedQuantity), 0) AS InflowQuantity  -- CORRECTED: ใช้ ReceivedQuantity
            FROM purchaseorders po                                   
            JOIN purchaseorderitems poi ON po.PurchaseOrderID = poi.PurchaseOrderID 
            WHERE po.OrderDate BETWEEN ? AND ? 
            GROUP BY ReportMonth
        `, [startDate, endDate]);

        // 3. ผสานข้อมูล Inflow และ Outflow (Logically correct for merging)
        const mergedMap = new Map();

        outflow.forEach(item => {
            mergedMap.set(item.ReportMonth, {
                ReportMonth: item.ReportMonth,
                OutflowQuantity: item.OutflowQuantity,
                InflowQuantity: 0 
            });
        });

        inflow.forEach(item => {
            if (mergedMap.has(item.ReportMonth)) {
                mergedMap.get(item.ReportMonth).InflowQuantity = item.InflowQuantity;
            } else {
                mergedMap.set(item.ReportMonth, {
                    ReportMonth: item.ReportMonth,
                    OutflowQuantity: 0, 
                    InflowQuantity: item.InflowQuantity
                });
            }
        });

        // แปลง Map เป็น Array และเรียงตามเดือน
        const mergedData = Array.from(mergedMap.values()).sort((a, b) => a.ReportMonth.localeCompare(b.ReportMonth));

        res.status(200).json({ 
            status: 'success', 
            message: 'Monthly Stock Inflow vs. Outflow retrieved successfully (Last 12 Months).',
            data: mergedData
        });

    } catch (error) {
        console.error("Error fetching stock flow:", error.message);
        // แสดงข้อความผิดพลาดที่แท้จริงจาก MySQL
        res.status(500).json({ status: 'error', message: error.message }); 
    } finally {
        // connection.release();
    }
});

// -----------------------------------------------------------------
// ENDPOINT 4: /api/dashboard/inventory-value-by-category - มูลค่าคงคลังตามหมวดหมู่ (New)
// -----------------------------------------------------------------
app.get('/api/dashboard/inventory-value-by-category', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const query = `
            SELECT 
                c.CategoryName,
                -- รวมมูลค่าคงคลังตามหมวดหมู่
                COALESCE(SUM(i.QuantityOnHand * pv.CostPrice), 0) AS Value
            FROM inventory i
            JOIN productvariants pv ON i.VariantID = pv.VariantID
            JOIN products p ON pv.ProductID = p.ProductID
            JOIN categories c ON p.CategoryID = c.CategoryID
            GROUP BY c.CategoryName
            ORDER BY Value DESC;
        `;
        const [rows] = await connection.execute(query); 

        res.status(200).json({ 
            status: 'success', 
            message: 'Inventory Value breakdown by Category retrieved successfully (for Pie Chart).',
            data: rows
        });

    } catch (error) {
        console.error("Error fetching inventory value by category:", error.message);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    } finally {
        // connection.release();
    }
});

// -----------------------------------------------------------------
// ENDPOINT 5: /api/dashboard/aged-inventory - สินค้าค้างสต็อกนาน (ใช้ SKU)
// -----------------------------------------------------------------
app.get('/api/dashboard/aged-inventory', authenticateToken, checkRole(["Admin"]), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        // Query เพื่อหาสินค้าที่มีสต็อกเหลือ แต่ไม่มีการขายในช่วง 90 วันที่ผ่านมา
        const query = `
            SELECT 
                p.ProductName, -- ชื่อสินค้าหลัก (จากตาราง products)
                pv.SKU, -- *** แก้ไข: ใช้ SKU แทน VariantName เพื่อการระบุสินค้าที่แม่นยำกว่า ***
                -- รวมยอดสต็อกคงเหลือจากทุก Location สำหรับ Variant นั้นๆ
                SUM(i.QuantityOnHand) AS StockOnHand, 
                -- คำนวณจำนวนวันตั้งแต่วันที่ขายครั้งล่าสุดจนถึงปัจจุบัน
                DATEDIFF(CURDATE(), MAX(o.OrderDate)) AS DaysSinceLastSale 
            FROM inventory i
            JOIN productvariants pv ON i.VariantID = pv.VariantID
            JOIN products p ON pv.ProductID = p.ProductID
            
            -- LEFT JOIN เพื่อดึงข้อมูลการขาย (รวมสินค้าที่ไม่เคยขายเลย)
            LEFT JOIN salesorderitems od ON i.VariantID = od.VariantID
            LEFT JOIN salesorders o ON od.SaleOrderID = o.SaleOrderID
            
            -- Group by VariantID เพื่อให้ได้ข้อมูลของ SKU ย่อยๆ ที่ค้างสต็อก
            -- *** แก้ไข: Group by pv.SKU แทน pv.VariantName ***
            GROUP BY pv.VariantID, p.ProductName, pv.SKU
            
            -- HAVING (เงื่อนไขสำหรับข้อมูลที่ถูกจัดกลุ่มแล้ว)
            HAVING 
                -- ต้องมีสต็อกเหลืออยู่
                SUM(i.QuantityOnHand) > 0 
                AND 
                (
                    -- เงื่อนไข 1: วันที่ขายล่าสุด (MAX(o.OrderDate)) เกิน 90 วัน หรือ
                    MAX(o.OrderDate) < DATE_SUB(CURDATE(), INTERVAL 90 DAY) 
                    -- เงื่อนไข 2: สินค้าไม่เคยถูกขายเลย (MAX(o.OrderDate) IS NULL)
                    OR MAX(o.OrderDate) IS NULL
                )
            ORDER BY DaysSinceLastSale DESC
            LIMIT 10;
        `;
        const [rows] = await connection.execute(query); 

        res.status(200).json({ 
            status: 'success', 
            message: 'Top 10 Slow-Moving Inventory (Not Sold in Last 90 Days) retrieved successfully (Using SKU).',
            data: rows
        });

    } catch (error) {
        console.error("Error fetching aged inventory:", error.message);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    } finally {
        // connection.release();
    }
});


// --- 5. Start the server ---
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
  console.log("API endpoints are now ready to be tested with your client or Postman.");
});
