const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        console.log('--- ENV DEBUG START ---');
        const keys = Object.keys(process.env).filter(k => !k.startsWith('npm_'));
        console.log('Key Count:', keys.length);
        keys.forEach(key => {
            console.log(`Key: [${key}] (Length: ${key.length}) - Type: ${typeof process.env[key]}`);
        });
        if (!process.env.MONGO_URI) {
            console.log('MONGO_URI is literally:', process.env.MONGO_URI);
            throw new Error('MONGO_URI Environment Variable is not defined!');
        }
        console.log('MONGO_URI detected with length:', process.env.MONGO_URI.length);
        console.log('--- ENV DEBUG END ---');
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        console.log(`Database Link: ${process.env.MONGO_URI}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
