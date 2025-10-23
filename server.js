import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { PORT } from "./source/config/globalkeys.js";
import { connectDatabase } from "./source/config/databaseConnection.js";
import route from "./source/routes/routes.js";

const app = express();

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
});

app.use(
  cors({
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(limiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", route);

if(process.env.NODE_ENV !== "test"){
connectDatabase();
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
 });
}

export default app;