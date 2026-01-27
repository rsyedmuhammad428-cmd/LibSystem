const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        console.log('--- ENV DEBUG START ---');
        const keys = Object.keys(process.env).filter(k => !k.startsWith('npm_') && !k.startsWith('VSCODE') && !k.startsWith('PROCESSOR'));
        console.log('Key Count:', keys.length);
        keys.forEach(key => {
            const val = process.env[key];
            console.log(`Key: ${JSON.stringify(key)} | Value Length: ${val ? val.length : 0}`);
        });

        const rawMongoUri = process.env.MONGO_URI;
        if (!rawMongoUri) {
            console.log('ERROR: MONGO_URI is missing from process.env');
            // Check for common typos or hidden spaces
            const similarKeys = Object.keys(process.env).filter(k => k.trim() === 'MONGO_URI');
            if (similarKeys.length > 0) {
                console.log('FOUND SIMILAR KEY:', JSON.stringify(similarKeys[0]), 'Try removing spaces in Railway!');
            }
            throw new Error('MONGO_URI Environment Variable is not defined!');
        }
        console.log('MONGO_URI detected successfully.');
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
