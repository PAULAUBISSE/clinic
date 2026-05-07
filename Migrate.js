require('dotenv').config();
const { pool, testConnection } = require('../src/config/database');

const queries = [
  `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'odonto_art'}\``,

  `CREATE TABLE IF NOT EXISTS usuarios (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nome        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    senha       VARCHAR(255) NOT NULL,
    perfil      ENUM('admin','dentista','recepcionista','paciente') NOT NULL DEFAULT 'paciente',
    ativo       TINYINT(1) NOT NULL DEFAULT 1,
    criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS dentistas (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id    INT NOT NULL UNIQUE,
    cro           VARCHAR(20) NOT NULL UNIQUE,
    especialidade VARCHAR(100),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS pacientes (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id    INT NOT NULL UNIQUE,
    cpf           VARCHAR(14) NOT NULL UNIQUE,
    data_nasc     DATE,
    telefone      VARCHAR(20),
    endereco      VARCHAR(255),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS procedimentos (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nome        VARCHAR(100) NOT NULL,
    descricao   TEXT,
    duracao_min INT NOT NULL DEFAULT 30,
    preco       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ativo       TINYINT(1) NOT NULL DEFAULT 1
  )`,

  `CREATE TABLE IF NOT EXISTS consultas (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    paciente_id      INT NOT NULL,
    dentista_id      INT NOT NULL,
    procedimento_id  INT,
    data_hora        DATETIME NOT NULL,
    status           ENUM('agendada','confirmada','realizada','cancelada') NOT NULL DEFAULT 'agendada',
    observacoes      TEXT,
    criado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (paciente_id)     REFERENCES pacientes(id),
    FOREIGN KEY (dentista_id)     REFERENCES dentistas(id),
    FOREIGN KEY (procedimento_id) REFERENCES procedimentos(id)
  )`,
];

(async () => {
  await testConnection();
  const conn = await pool.getConnection();
  try {
    for (const sql of queries) {
      await conn.query(sql);
      console.log(' Query executada com sucesso');
    }
    console.log('\n Banco de dados criado e tabelas configuradas!\n');
  } catch (err) {
    console.error(' Erro na migração:', err.message);
  } finally {
    conn.release();
    process.exit(0);
  }
})();