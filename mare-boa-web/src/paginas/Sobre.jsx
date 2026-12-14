import { Link } from 'react-router-dom';
import { useTitulo } from '../hooks/useTitulo.js';
import '../estilos/sobre.css';

export default function Sobre() {
  useTitulo('Como calculamos a nota');

  return (
    <article className="limite sobre">
      <h1>Como calculamos a nota</h1>
      <p className="sobre__intro">
        O Maré Boa responde «vale a pena ir hoje?» para quem pratica kitesurf, surf e stand-up paddle (SUP) no litoral do
        Ceará. Ele junta vento, ondas e clima de um modelo de previsão e transforma tudo em uma nota de 0 a 100 por
        praia, por hora e por esporte.
      </p>

      <section aria-labelledby="s-nota">
        <h2 id="s-nota">A nota de 0 a 100</h2>
        <p>
          Cada esporte olha alguns fatores. Cada fator recebe uma sub-nota de 0 a 1, e a nota é a soma ponderada delas.
          Se um fator estiver sem dado, ele é ignorado e os outros ganham peso. Se o fator mais importante do esporte
          estiver ruim, a nota fica limitada: sem vento suficiente para o kite, por exemplo, ela não passa de 30, mesmo com
          o mar bonito.
        </p>
        <table className="tabela">
          <caption>Fatores de cada esporte e o peso de cada um na nota</caption>
          <thead>
            <tr><th scope="col">Esporte</th><th scope="col">Fatores e pesos</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">Kitesurf</th><td>Vento 40% · direção do vento 20% · rajada 15% · ondas 10% · chuva 10%</td></tr>
            <tr><th scope="row">Surf</th><td>Altura da onda 30% · vento 25% · período do swell 20% · direção do swell 20%</td></tr>
            <tr><th scope="row">SUP</th><td>Vento 40% · mar calmo 25% · direção do vento 15% · chuva 10% · UV 5%</td></tr>
          </tbody>
        </table>
      </section>

      <section aria-labelledby="s-nivel">
        <h2 id="s-nivel">O que muda com o seu nível</h2>
        <p>Iniciante, intermediário e avançado têm faixas ideais diferentes. Fora delas, a sub-nota cai aos poucos.</p>
        <table className="tabela">
          <caption>Faixa ideal de cada fator, por nível</caption>
          <thead>
            <tr>
              <th scope="col">Fator</th>
              <th scope="col">Iniciante</th>
              <th scope="col">Intermediário</th>
              <th scope="col">Avançado</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">Kitesurf: vento</th><td>12 a 20 nós</td><td>15 a 25 nós</td><td>16 a 30 nós</td></tr>
            <tr><th scope="row">Surf: altura</th><td>0,5 a 1 m</td><td>1 a 2 m</td><td>1,5 a 3 m</td></tr>
            <tr><th scope="row">SUP: vento</th><td>até 6 nós</td><td>até 8 nós</td><td>até 8 nós</td></tr>
          </tbody>
        </table>
      </section>

      <section aria-labelledby="s-direcao">
        <h2 id="s-direcao">A direção do vento depende da praia</h2>
        <p>
          Cada praia tem uma orientação, a direção para onde ela «olha» o mar. Com ela, o vento é classificado como
          onshore (vem do mar), side-onshore, side-shore, side-offshore ou offshore (vem da terra). No kitesurf, o vento
          side-onshore é o ideal, e o offshore é perigoso porque pode levar o praticante para longe da costa. No surf, vento
          fraco vindo da terra deixa o mar limpo. No SUP, o vento offshore também pede atenção.
        </p>
      </section>

      <section aria-labelledby="s-seguranca">
        <h2 id="s-seguranca">Quando a nota é bloqueada</h2>
        <p>
          Algumas condições anulam a nota, qualquer que seja a pontuação, e o veredito vira «Não recomendado»:
        </p>
        <ul>
          <li>risco de raios;</li>
          <li>vento offshore forte (a partir de 10 nós no kitesurf, 8 nós no SUP e 22 nós no surf);</li>
          <li>rajadas muito acima do que o modelo costuma mostrar na praia (kitesurf);</li>
          <li>vento acima do limite do esporte: 28, 35 ou 40 nós no kitesurf, conforme o nível, e 18 nós no SUP;</li>
          <li>ondas acima do limite: 3,5 m no kitesurf, 1,5 m no SUP e 2, 3,5 ou 5 m no surf, conforme o nível.</li>
        </ul>
      </section>

      <section aria-labelledby="s-veredito">
        <h2 id="s-veredito">Os vereditos</h2>
        <table className="tabela tabela--curta">
          <caption>Nota e veredito correspondente</caption>
          <thead>
            <tr><th scope="col">Nota</th><th scope="col">Veredito</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">80 a 100</th><td>Ótimo</td></tr>
            <tr><th scope="row">65 a 79</th><td>Bom</td></tr>
            <tr><th scope="row">45 a 64</th><td>Regular</td></tr>
            <tr><th scope="row">25 a 44</th><td>Fraco</td></tr>
            <tr><th scope="row">0 a 24, ou bloqueada</th><td>Não recomendado</td></tr>
          </tbody>
        </table>
        <p>Quando falta o dado principal de uma hora, ela aparece como «Sem dados», e não como uma nota inventada.</p>
      </section>

      <section aria-labelledby="s-janela">
        <h2 id="s-janela">A melhor janela do dia</h2>
        <p>
          É a sequência de 2 a 4 horas seguidas (estendida até 6 quando as horas vizinhas são parecidas), entre 5h e 18h,
          sem nenhuma hora bloqueada e com todas as notas de pelo menos 50. A nota do dia é a média dessa janela. Se não
          existir janela, a nota do dia fica limitada a 44.
        </p>
      </section>

      <section aria-labelledby="s-dados">
        <h2 id="s-dados">De onde vêm os dados</h2>
        <ul>
          <li>
            Vento, rajada, chuva, temperatura, UV e ondas vêm da <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>{' '}
            (licença CC BY 4.0). Atualizamos tudo a cada hora, e o aviso «atualizado há…» mostra a idade do dado.
          </li>
          <li>
            A <strong>maré é uma estimativa</strong>: é o nível do mar do modelo, que pode errar perto da costa. Ela não
            substitui a tábua de marés oficial e não entra na nota.
          </li>
          <li>
            A <strong>rajada</strong> do modelo costuma ser maior do que a vista em outros aplicativos. Por isso medimos só
            o excesso acima do padrão do modelo para cada praia.
          </li>
          <li>
            O modelo de ondas é regional e não enxerga os detalhes de cada pico. As ondas servem como referência, não como
            medição.
          </li>
          <li>
            As orientações da costa e as faixas de swell de cada praia são estimativas e podem ser ajustadas.
          </li>
        </ul>
      </section>

      <section aria-labelledby="s-limites">
        <h2 id="s-limites">O que a nota não sabe</h2>
        <p>
          A nota vem de uma previsão, não de uma observação do mar agora. Correnteza, bancos de areia, quantidade de gente
          na água, estado do equipamento e a sua experiência com o local não entram no cálculo. Os pesos e limites foram
          definidos pelo autor do projeto e ainda podem ser calibrados com o uso real.
        </p>
      </section>

      <section aria-labelledby="s-aviso">
        <h2 id="s-aviso">Aviso</h2>
        <p>
          <strong>O Maré Boa é informativo.</strong> As previsões podem errar, e a decisão de entrar no mar é sempre do
          praticante.
        </p>
        <p>
          Este é um projeto de portfólio, sem fins comerciais, feito com Node.js, PostgreSQL e React.{' '}
          <Link to="/">Voltar às praias</Link>
        </p>
      </section>
    </article>
  );
}