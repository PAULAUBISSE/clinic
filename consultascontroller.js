const { pool } = require('../config/database');

// Listar consultas (admin/recepcionista veem todas; paciente vê as suas; dentista vê as suas)
async function listar(req, res) {
  const { perfil, id: userId } = req.usuario;
  try {
    let sql = `
      SELECT c.id, c.data_hora, c.status, c.observacoes,
             p.id AS paciente_id, up.nome AS paciente_nome,
             d.id AS dentista_id, ud.nome AS dentista_nome,
             pr.nome AS procedimento
      FROM consultas c
      JOIN pacientes p  ON c.paciente_id = p.id
      JOIN usuarios up  ON p.usuario_id  = up.id
      JOIN dentistas d  ON c.dentista_id = d.id
      JOIN usuarios ud  ON d.usuario_id  = ud.id
      LEFT JOIN procedimentos pr ON c.procedimento_id = pr.id
    `;
    const params = [];

    if (perfil === 'paciente') {
      sql += ' WHERE p.usuario_id = ?';
      params.push(userId);
    } else if (perfil === 'dentista') {
      sql += ' WHERE d.usuario_id = ?';
      params.push(userId);
    }

    sql += ' ORDER BY c.data_hora DESC';
    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao listar consultas.', detalhe: err.message });
  }
}

// Buscar consulta por ID
async function buscarPorId(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT c.*, up.nome AS paciente_nome, ud.nome AS dentista_nome, pr.nome AS procedimento
       FROM consultas c
       JOIN pacientes p  ON c.paciente_id = p.id
       JOIN usuarios up  ON p.usuario_id  = up.id
       JOIN dentistas d  ON c.dentista_id = d.id
       JOIN usuarios ud  ON d.usuario_id  = ud.id
       LEFT JOIN procedimentos pr ON c.procedimento_id = pr.id
       WHERE c.id = ?`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ erro: 'Consulta não encontrada.' });
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao buscar consulta.', detalhe: err.message });
  }
}

// Agendar nova consulta
async function agendar(req, res) {
  const { paciente_id, dentista_id, procedimento_id, data_hora, observacoes } = req.body;

  if (!paciente_id || !dentista_id || !data_hora) {
    return res.status(400).json({ erro: 'paciente_id, dentista_id e data_hora são obrigatórios.' });
  }

  try {
    // Verificar conflito de horário para o dentista
    const [conflito] = await pool.query(
      `SELECT id FROM consultas
       WHERE dentista_id = ? AND data_hora = ? AND status NOT IN ('cancelada')`,
      [dentista_id, data_hora]
    );
    if (conflito.length > 0) {
      return res.status(409).json({ erro: 'Dentista já possui consulta neste horário.' });
    }

    const [result] = await pool.query(
      `INSERT INTO consultas (paciente_id, dentista_id, procedimento_id, data_hora, observacoes)
       VALUES (?, ?, ?, ?, ?)`,
      [paciente_id, dentista_id, procedimento_id || null, data_hora, observacoes || null]
    );

    return res.status(201).json({ mensagem: 'Consulta agendada com sucesso!', id: result.insertId });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao agendar consulta.', detalhe: err.message });
  }
}

// Atualizar status ou dados da consulta
async function atualizar(req, res) {
  const { id } = req.params;
  const { status, observacoes, data_hora } = req.body;

  try {
    const [existe] = await pool.query('SELECT id FROM consultas WHERE id = ?', [id]);
    if (existe.length === 0) return res.status(404).json({ erro: 'Consulta não encontrada.' });

    await pool.query(
      `UPDATE consultas SET
         status      = COALESCE(?, status),
         observacoes = COALESCE(?, observacoes),
         data_hora   = COALESCE(?, data_hora)
       WHERE id = ?`,
      [status || null, observacoes || null, data_hora || null, id]
    );

    return res.json({ mensagem: 'Consulta atualizada com sucesso!' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao atualizar consulta.', detalhe: err.message });
  }
}

// Cancelar consulta
async function cancelar(req, res) {
  const { id } = req.params;
  try {
    const [existe] = await pool.query('SELECT id, status FROM consultas WHERE id = ?', [id]);
    if (existe.length === 0) return res.status(404).json({ erro: 'Consulta não encontrada.' });
    if (existe[0].status === 'cancelada') {
      return res.status(400).json({ erro: 'Consulta já está cancelada.' });
    }

    await pool.query("UPDATE consultas SET status = 'cancelada' WHERE id = ?", [id]);
    return res.json({ mensagem: 'Consulta cancelada com sucesso!' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao cancelar consulta.', detalhe: err.message });
  }
}

module.exports = { listar, buscarPorId, agendar, atualizar, cancelar };