try { process.loadEnvFile(require('path').join(__dirname, '.env')); } catch (e) {}
const app = require('./src/app');
const { PORT } = require('./src/config');

app.listen(PORT, () => console.log(`ATHAR sur http://localhost:${PORT}`));
