import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import { Client, GatewayIntentBits } from "discord.js";

const app = express();
app.use(bodyParser.json());

// ==== CONFIG ====
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
const PROXY_SECRET_KEY = process.env.PROXY_SECRET_KEY;
const PORT = process.env.PORT || 10000;
// ================

// Memory store for Discord → Roblox messages
let messages = [];

// Initialize Discord Bot
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

client.on("messageCreate", (msg) => {
  if (msg.author.bot) return;
  if (msg.channel.id !== DISCORD_CHANNEL_ID) return;

  messages.push({
    username: msg.author.username,
    content: msg.content,
  });

  if (messages.length > 100) messages.shift();
});

app.get("/messages", (req, res) => {
  res.json(messages);
});

app.post("/roblox-message", async (req, res) => {
  const provided = req.header("x-secret-key");
  if (provided !== PROXY_SECRET_KEY) return res.status(401).send("Unauthorized");

  const { username, message } = req.body;
  try {
    const channel = await client.channels.fetch(DISCORD_CHANNEL_ID);
    await channel.send(`**[Roblox] ${username}:** ${message}`);
    res.sendStatus(200);
  } catch (err) {
    console.error("Failed to relay Roblox message:", err);
    res.sendStatus(500);
  }
});

app.listen(PORT, () => console.log(`🌐 Server running on port ${PORT}`));

client.login(DISCORD_TOKEN);
