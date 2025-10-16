const express = require("express");
const path = require("path");
const db = require("./db");
const nodemailer = require("nodemailer");
const bodyParser = require("body-parser");
const PDFDocument = require("pdfkit");
require("dotenv").config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.query(
    "SELECT * FROM users WHERE email=? AND password=?",
    [email, password],
    (err, result) => {
      if (err) return res.status(500).send("DB error");
      if (result.length > 0) {
        res.redirect("/dashboard.html");
      } else {
        res.send("<h3> Invalid Email or Password</h3><a href='/'>Back</a>");
      }
    }
  );
});
app.post("/forgot", (req, res) => {
  const { email } = req.body;

  db.query("SELECT * FROM users WHERE email=?", [email], (err, result) => {
    if (err) return res.status(500).send("DB error");
    if (result.length === 0) return res.send(" Email not found");

    const otp = Math.floor(100000 + Math.random() * 900000);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Speeding Fine Portal - Password Reset Verification",
      text: `Your verification code is: ${otp}`
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) {
        console.error(err);
        res.send(" Error sending email");
      } else {
        console.log("Email sent:", info.response);
        res.send(`Verification code sent to ${email}`);
      }
    });
  });
});
app.post("/api/issue-fine", (req, res) => {
  const { number_plate, speed } = req.body;
  if (!number_plate || !speed) return res.status(400).send("Missing data");

  const fine_amount = speed > 60 ? (speed - 60) * 10 : 0;

  const sql = `INSERT INTO violations 
    (number_plate, speed_recorded, speed_limit, violation_time, fine_amount) 
    VALUES (?, ?, ?, NOW(), ?)`;

  const params = [number_plate, speed, 60, fine_amount];
  db.query(sql, params, (err) => {
    if (err) {
      console.error("DB Error:", err);
      return res.status(500).send("DB Error");
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=fine_${number_plate}.pdf`
    );

    const doc = new PDFDocument();
    doc.pipe(res);
    doc.fontSize(16).text("Speeding Fine Notice", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Vehicle Number: ${number_plate}`);
    doc.text(`Recorded Speed: ${speed} km/h`);
    doc.text(`Speed Limit: 60 km/h`);
    doc.text(`Fine Amount: Rs.${fine_amount}`);
    doc.text(`Violation Time: ${new Date().toLocaleString()}`);
    doc.end();
  });
});

app.listen(PORT, () =>
  console.log(` Server running at http://localhost:${PORT}`)
);
