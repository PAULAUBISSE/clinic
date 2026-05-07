const express = require('express');
const router  = express.Router();
const pCtrl   = require('../controllers/pacientesController');
const prCtrl  = require('../controllers/procedimentosController');
const { autenticar, autorizar } = require('../middlewares/auth');


router.get('/pacientes',     autenticar, autorizar('admin','recepcionista','dentista'), pCtrl.listar);
router.get('/pacientes/:id', autenticar, pCtrl.buscarPorId);
router.post('/pacientes',    pCtrl.criar); // Cadastro público
router.put('/pacientes/:id', autenticar, pCtrl.atualizar);


router.get('/procedimentos',     autenticar, prCtrl.listar);
router.post('/procedimentos',    autenticar, autorizar('admin'), prCtrl.criar);
router.put('/procedimentos/:id', autenticar, autorizar('admin'), prCtrl.atualizar);

module.exports = router;