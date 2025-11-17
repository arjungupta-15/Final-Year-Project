// Bootstrap via MVC app
require('dotenv').config();
const app = require('./src/app');
const { startScheduler } = require('./src/scheduler');

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Helpwise backend listening on http://localhost:${PORT}`);
  startScheduler();
});