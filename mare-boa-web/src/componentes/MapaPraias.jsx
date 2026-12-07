import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { VEREDITOS } from '../utils/veredito.js';
import '../estilos/mapa.css';

// || (e não ??): uma variável vazia no .env também cai no padrão
const TILES = import.meta.env.VITE_TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUICAO =
  import.meta.env.VITE_TILES_ATRIBUICAO ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const CENTRO_CEARA = [-3.6, -38.8];
const LEGENDA = ['otimo', 'bom', 'regular', 'fraco', 'nao_recomendado'];

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function criarIcone(praia, ref, ativo) {
  const v = VEREDITOS[ref.veredito] ? ref.veredito : 'sem_dados';
  return L.divIcon({
    className: 'pino-wrap',
    iconSize: null,
    html: `<span class="pino${ativo ? ' pino--ativo' : ''}" data-v="${v}"><b>${ref.nota ?? '—'}</b>${escapar(praia.nome)}</span>`,
  });
}

// Ícone com a mesma identidade enquanto nada muda: o Leaflet só recria o elemento se o ícone for outro
const cacheIcones = new Map();
function iconeDe(praia, ref, ativo) {
  const chave = `${praia.slug}|${praia.nome}|${ref.nota}|${ref.veredito}|${ativo}`;
  if (!cacheIcones.has(chave)) {
    if (cacheIcones.size > 200) cacheIcones.clear();
    cacheIcones.set(chave, criarIcone(praia, ref, ativo));
  }
  return cacheIcones.get(chave);
}

// Reenquadra o mapa só quando muda o conjunto de praias, não a cada renderização
function Enquadrar({ pontos, chave }) {
  const mapa = useMap();

  useEffect(() => {
    if (pontos.length === 0) return;
    mapa.fitBounds(L.latLngBounds(pontos), { padding: [60, 60], maxZoom: 11 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapa, chave]);

  return null;
}

export default function MapaPraias({ itens, ativa, aoPassarMouse }) {
  const navegar = useNavigate();
  const pontos = useMemo(() => itens.map(({ praia }) => [praia.latitude, praia.longitude]), [itens]);
  const chave = itens.map(({ praia }) => praia.slug).join(',');

  return (
    <div className="mapa">
      <MapContainer
        center={CENTRO_CEARA}
        zoom={9}
        zoomControl={false}
        scrollWheelZoom={false}
        className="mapa__quadro"
      >
        <TileLayer url={TILES} attribution={ATRIBUICAO} />
        <ZoomControl position="topright" />
        <Enquadrar pontos={pontos} chave={chave} />
        {itens.map(({ praia, ref }) => (
          <Marker
            key={praia.slug}
            position={[praia.latitude, praia.longitude]}
            icon={iconeDe(praia, ref, ativa === praia.slug)}
            title={`${praia.nome}: nota ${ref.nota ?? 'sem dados'}`}
            zIndexOffset={ativa === praia.slug ? 1000 : 0}
            eventHandlers={{
              click: () => navegar(`/praia/${praia.slug}`),
              mouseover: () => aoPassarMouse?.(praia.slug),
              mouseout: () => aoPassarMouse?.(null),
            }}
          />
        ))}
      </MapContainer>

      <ul className="legenda" aria-label="Legenda das cores">
        {LEGENDA.map((v) => (
          <li key={v} data-v={v}>
            <i aria-hidden="true" />
            {VEREDITOS[v].rotulo}
          </li>
        ))}
      </ul>
    </div>
  );
}