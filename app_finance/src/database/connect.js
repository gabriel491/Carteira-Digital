const mongoose = require("mongoose");

const connectToDatabase = async () => {
  try {
    await mongoose.connect(
      `mongodb://${process.env.MONGODB_USERNAME}:${process.env.MONGODB_PASSWORD}${process.env.MONGODB_URI}`
    );
    console.log("Conexão efetuada com sucesso!");
  } catch (error) {
    console.error("Falha ao conectar ao MongoDB:", error.message);
    throw error;
  }
};

module.exports = connectToDatabase;
