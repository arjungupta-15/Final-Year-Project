const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:3000,http://localhost:3002').split(',');

module.exports = {
  corsOrigin,
  corsOrigins,
  glpi: {
    baseUrl: process.env.GLPI_BASE_URL,
    appToken: process.env.GLPI_APP_TOKEN,
    userToken: process.env.GLPI_USER_TOKEN,
  },
  solman: {
    baseUrl: process.env.SOLMAN_BASE_URL,
    username: process.env.SOLMAN_USERNAME,
    password: process.env.SOLMAN_PASSWORD,
  },
  imap: {
    host: process.env.IMAP_HOST,
    port: Number(process.env.IMAP_PORT || 993),
    user: process.env.IMAP_USER,
    pass: process.env.IMAP_PASS,
  },
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3308),
    user: process.env.MYSQL_USER || 'glpi',
    pass: process.env.MYSQL_PASS || 'glpi',
    db: process.env.MYSQL_DB || 'glpidb',
  },
};