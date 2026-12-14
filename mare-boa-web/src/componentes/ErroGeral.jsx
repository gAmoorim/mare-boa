import { Component } from 'react';

export default class ErroGeral extends Component {
  state = { erro: null };

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    console.error(erro, info);
  }

  render() {
    if (!this.state.erro) return this.props.children;

    return (
      <div className="limite" role="alert" style={{ padding: '40px 16px' }}>
        <h1>Algo deu errado</h1>
        <p>A página encontrou um problema inesperado. Recarregar costuma resolver.</p>
        <button type="button" className="botao" onClick={() => window.location.reload()}>
          Recarregar a página
        </button>
      </div>
    );
  }
}