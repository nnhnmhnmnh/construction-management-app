# Construction Material Management System (MERN Stack)
## Overview

This web application is designed to streamline the quotation, order, and delivery management processes for small and medium-sized construction businesses.
Built with the MERN stack (MongoDB, Express.js, ReactJS, Node.js), it replaces manual workflows with an efficient, automated, and user-friendly system.

The project combines two core modules:
- 1️⃣ Quotation Management – Create and send professional quotations for construction materials.
- 2️⃣ Order & Delivery Management – Manage customer orders, track deliveries, and visualize key business metrics.

## 📸 Screenshots
<!-- ![screenshots](screenshots/image1.png)
![screenshots](screenshots/image3.png)
![screenshots](screenshots/image13.png)
![screenshots](screenshots/image15.png)
![screenshots](screenshots/image19.png)
![screenshots](screenshots/image23.png)
![screenshots](screenshots/image8.png)
![screenshots](screenshots/image9.png)
![screenshots](screenshots/image10.png) -->
| ![image1](screenshots/image1.png) | ![image3](screenshots/image3.png) | ![image13](screenshots/image13.png) |
|-----------------------------------|-----------------------------------|-------------------------------------|
| ![image15](screenshots/image15.png) | ![image19](screenshots/image19.png) | ![image23](screenshots/image23.png) |
| ![image8](screenshots/image8.png) | ![screenshots](screenshots/image9.png) | ![screenshots](screenshots/image10.png) |

## Key Features

### 🧾 Quotation Management:

- Manage materials and customer data

- Generate professional PDF quotations automatically

- Calculate totals and manage reserved stock quantities

- Send quotations via email directly to customers

### 📦 Order & Delivery Management:

- Manage orders with search, filter, and sorting capabilities

- Track delivery status and schedules via an interactive calendar

- Visualize key business metrics on a dynamic dashboard

- Update and monitor real-time operational progress

### 🔐 Authentication & Security:

- JWT-based authentication

- Role-based access control

### 💡 User Experience:

- Responsive, modern UI built with ReactJS + Tailwind CSS

- Fast and intuitive interactions powered by RESTful APIs

## 🧩 Tech Stack
| Layer                | Technology                                                        |
| -------------------- | ----------------------------------------------------------------- |
| **Frontend**         | ReactJS, Tailwind CSS, React Router, Axios, React Table, Chart.js |
| **Backend**          | Node.js, Express.js, PDFKit, Nodemailer, JWT                      |
| **Database**         | MongoDB (NoSQL)                                                   |
| **Additional Tools** | Day.js, Mongoose, RESTful API architecture                        |

## ⚙️ Installation & Setup
1️⃣ Clone the repository
```
git clone https://github.com/yourusername/construction-management-app.git
cd construction-management-app
```

2️⃣ Install dependencies
```
npm install
```

3️⃣ Run both backend & frontend concurrently
```
npm run dev
```

This will:

- Start the backend server (`backend/server.js`) with Nodemon

- Start the frontend React app (`frontend/`) on port 3000

## 🗄️ Database Setup

The project uses MongoDB as the main database.
You can either import sample data or create a clean admin account manually.

### 🧰 Option 1: Import sample data (recommended)

Sample data is provided in the `/sample_data` folder.

Import using MongoDB CLI:
```
mongorestore --uri="mongodb://localhost:27017/construction_management" ./sample_data/db_bson
```

Or import using MongoDB Compass:

1. Open MongoDB Compass

2. Connect to your MongoDB instance

3. Create a new database named `construction_management`

4. For each collection, click Import Data and select the corresponding JSON file in `sample_data/db_json/`

### 👤 Option 2: Create an admin account manually

You can create a new admin user directly from the backend route.

1. Open the file:
```
backend/routes/adminRoutes.js
```

2. Uncomment this section:
```
// Optional: create initial admin (run once)
// router.get('/setup-admin', async (req, res) => {
//   const hashed = await bcrypt.hash('admin123', 10);
//   await Admin.create({ email: 'admin@example.com', password: hashed });
//   res.send('Admin created');
// });
```

3. Start the server and visit:
```
http://localhost:5000/api/admin/setup-admin
```

4. Once you see "Admin created", comment the section again and restart the server.

Login credentials:
```
Email: admin@example.com
Password: admin123
```

## 🧪 Development Notes

Ensure MongoDB is running locally (`mongodb://localhost:27017`)

Configure .env for frontend with:
```
REACT_APP_API_URL=http://localhost:5000
```

Configure .env for backend with:
```
MONGO_URI=mongodb://localhost:27017/construction_management
JWT_SECRET=your_secret_key
EMAIL_USER=youremail@example.com
EMAIL_PASS=yourpassword
PORT=5000
```
- To enable email sending (quotation export), configure EMAIL_USER and EMAIL_PASS in your .env.
- You can skip this if you only want to test the frontend and backend locally.