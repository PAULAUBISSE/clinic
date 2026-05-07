const { pool } = require('../config/database');

async function listar(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM procedimentos WHERE ativo = 1 ORDER BY nome');
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao listar procedimentos.', detalhe: err.message });
  }
}

async function criar(req, res) {
  const { nome, descricao, duracao_min, preco } = req.body;
  if (!nome || !preco) return res.status(400).json({ erro: 'nome e preco são obrigatórios.' });
  try {
    const [result] = await pool.query(
      'INSERT INTO procedimentos (nome, descricao, duracao_min, preco) VALUES (?, ?, ?, ?)',
      [nome, descricao || null, duracao_min || 30, preco]
    );
    return res.status(201).json({ mensagem: 'Procedimento criado!', id: result.insertId });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao criar procedimento.', detalhe: err.message });
  }
}

async function atualizar(req, res) {
  const { id } = req.params;
  const { nome, descricao, duracao_min, preco, ativo } = req.body;
  try {
    await pool.query(
      `UPDATE procedimentos SET
         nome       = COALESCE(?, nome),
         descricao  = COALESCE(?, descricao),
         duracao_min= COALESCE(?, duracao_min),
         preco      = COALESCE(?, preco),
         ativo      = COALESCE(?, ativo)
       WHERE id = ?`,
      [nome||null, descricao||null, duracao_min||null, preco||null, ativo??null, id]
    );
    return res.json({ mensagem: 'Procedimento atualizado!' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao atualizar procedimento.', detalhe: err.message });
  }
}

module.exports = { listar, criar, atualizar };