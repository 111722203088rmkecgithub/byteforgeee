// server.js
import 'dotenv/config';   // also run: npm install dotenv
import express from "express";
import cors from "cors";
import apiRoutes from "./routes/api.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", apiRoutes);

app.get("/health", (_, res) => res.json({ status: "ok", ts: Date.now() }));

app.listen(PORT, () => {
  console.log(`\n Multi-Agent Quiz Backend running on http://localhost:${PORT}`);
  console.log(`   API Key: ${process.env.GROQ_API_KEY ? " Set" : " Missing!"}\n`);
});
