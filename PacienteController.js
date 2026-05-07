const { pool } = require('../config/database');

async function listar(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, u.nome, u.email, p.cpf, p.data_nasc, p.telefone, p.endereco
       FROM pacientes p JOIN usuarios u ON p.usuario_id = u.id
       WHERE u.ativo = 1 ORDER BY u.nome`
    );
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao listar pacientes.', detalhe: err.message });
  }
}

async function buscarPorId(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT p.id, u.nome, u.email, p.cpf, p.data_nasc, p.telefone, p.endereco
       FROM pacientes p JOIN usuarios u ON p.usuario_id = u.id WHERE p.id = ?`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ erro: 'Paciente não encontrado.' });
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao buscar paciente.', detalhe: err.message });
  }
}

async function criar(req, res) {
  const { nome, email, senha, cpf, data_nasc, telefone, endereco } = req.body;
  if (!nome || !email || !senha || !cpf) {
    return res.status(400).json({ erro: 'nome, email, senha e cpf são obrigatórios.' });
  }

  const bcrypt = require('bcryptjs');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(senha, 10);
    const [u] = await conn.query(
      'INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)',
      [nome, email, hash, 'paciente']
    );
    await conn.query(
      'INSERT INTO pacientes (usuario_id, cpf, data_nasc, telefone, endereco) VALUES (?, ?, ?, ?, ?)',
      [u.insertId, cpf, data_nasc || null, telefone || null, endereco || null]
    );
    await conn.commit();
    return res.status(201).json({ mensagem: 'Paciente cadastrado com sucesso!', usuario_id: u.insertId });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ erro: 'Erro ao cadastrar paciente.', detalhe: err.message });
  } finally {
    conn.release();
  }
}

async function atualizar(req, res) {
  const { id } = req.params;
  const { nome, telefone, endereco, data_nasc } = req.body;
  try {
    const [p] = await pool.query('SELECT usuario_id FROM pacientes WHERE id = ?', [id]);
    if (p.length === 0) return res.status(404).json({ erro: 'Paciente não encontrado.' });

    if (nome) await pool.query('UPDATE usuarios SET nome = ? WHERE id = ?', [nome, p[0].usuario_id]);
    await pool.query(
      'UPDATE pacientes SET telefone = COALESCE(?,telefone), endereco = COALESCE(?,endereco), data_nasc = COALESCE(?,data_nasc) WHERE id = ?',
      [telefone || null, endereco || null, data_nasc || null, id]
    );
    return res.json({ mensagem: 'Paciente atualizado com sucesso!' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao atualizar paciente.', detalhe: err.message });
  }
}

module.exports = { listar, buscarPorId, criar, atualizar };