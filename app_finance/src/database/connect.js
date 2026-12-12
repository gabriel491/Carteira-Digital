const mongoose = require("mongoose");

let connectionPromise;

const connectToDatabase = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  const uri = process.env.MONGODB_URI;
  const connectionString = uri?.startsWith("mongodb")
    ? uri
    : `mongodb://${encodeURIComponent(process.env.MONGODB_USERNAME || "")}:${encodeURIComponent(process.env.MONGODB_PASSWORD || "")}${uri || ""}`;
  if (!uri) throw new Error("MONGODB_URI não configurada.");

  connectionPromise = mongoose.connect(connectionString)
    .catch((error) => {
      console.error("Falha ao conectar ao MongoDB:", error.message);
      throw error;
    })
    .finally(() => { connectionPromise = undefined; });

  await connectionPromise;
  console.log("Conexão efetuada com sucesso!");
};

module.exports = connectToDatabase;
