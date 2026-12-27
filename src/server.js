require('dotenv').config();
const app = require('./app');
const { iniciarAgendadorLocal } = require('./services/agendadorLocal')

const porta = process.env.PORT || 3000;

app.listen(porta, () => {
    console.log(`API rodando na porta ${porta}`);
    // Só no computador de desenvolvimento: em produção, quem atualiza é o Github Actions
    if (process.env.ATUALIZAR_AUTOMATICO === 'true' && process.env.NODE_ENV !== 'production') {
        iniciarAgendadorLocal()
    }
});