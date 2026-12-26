import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { VEREDITOS } from '../utils/veredito.js';
import { distanciaKm } from '../utils/geo.js';
import Icone from './Icones.jsx';
import '../estilos/mapa.css';

// || (e não ??): uma variável vazia no .env também cai no padrão
const TILES = import.meta.env.VITE_TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUICAO =
  import.meta.env.VITE_TILES_ATRIBUICAO ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const CENTRO_CEARA = [-3.6, -38.8];
const LEGENDA = ['otimo', 'bom', 'regular', 'fraco', 'nao_recomendado'];
const PIN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 22s-7.5-6.4-7.5-12a7.5 7.5 0 0 1 15 0c0 5.6-7.5 12-7.5 12z" fill="currentColor"/><circle cx="12" cy="10" r="2.8" fill="#fff"/></svg>';

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Ícones guardados: o Leaflet só recria o elemento se o ícone for outro
const cacheIcones = new Map();
function iconeDe(praia, ref, ativo) {
  const v = VEREDITOS[ref.veredito] ? ref.veredito : 'sem_dados';
  const chave = `${praia.slug}|${praia.nome}|${v}|${ativo}`;
  if (!cacheIcones.has(chave)) {
    if (cacheIcones.size > 200) cacheIcones.clear();
    cacheIcones.set(chave, L.divIcon({
      className: 'pino-wrap',
      iconSize: null,
      html: `<span class="pino${ativo ? ' pino--ativo' : ''}" data-v="${v}">${PIN}<b>${escapar(praia.nome)}</b></span>`,
    }));
  }
  return cacheIcones.get(chave);
}
const iconeEu = L.divIcon({ className: 'pino-wrap', iconSize: null, html: '<span class="eu"></span>' });

// Reenquadra só quando muda o conjunto de praias (ou a posição do usuário aparece)
function Enquadrar({ pontos, chave }) {
  const mapa = useMap();

  useEffect(() => {
    if (pontos.length === 0) return;
    mapa.fitBounds(L.latLngBounds(pontos), { padding: [60, 60], maxZoom: 11 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapa, chave]);

  return null;
}

export default function MapaPraias({ itens, ativa, aoPassarMouse, usuario, aoLocalizar, buscando }) {
  const navegar = useNavigate();

  const pontos = useMemo(() => {
    const base = itens.map(({ praia }) => [praia.latitude, praia.longitude]);
    // O ponto do usuário só entra no enquadramento se estiver perto das praias
    if (usuario) {
      const perto = Math.min(...itens.map(({ praia }) => distanciaKm(usuario, { lat: praia.latitude, lon: praia.longitude })));
      if (perto < 150) base.push([usuario.lat, usuario.lon]);
    }
    return base;
  }, [itens, usuario]);
  const chave = `${itens.map(({ praia }) => praia.slug).join(',')}${usuario ? '|u' : ''}`;

  return (
    <div className="mapa">
      <MapContainer center={CENTRO_CEARA} zoom={9} zoomControl={false} scrollWheelZoom={false} className="mapa__quadro">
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
        {usuario && (
          <Marker position={[usuario.lat, usuario.lon]} icon={iconeEu} interactive={false} keyboard={false} zIndexOffset={-500} />
        )}
      </MapContainer>

      <button type="button" className="gps" onClick={aoLocalizar} disabled={buscando} aria-pressed={Boolean(usuario)}
        aria-label={usuario ? 'Atualizar minha localização' : 'Usar minha localização'}>
        <Icone nome="gps" />
      </button>

      <ul className="legenda" aria-label="Legenda das cores">
        {LEGENDA.map((v) => (
          <li key={v} data-v={v}><i aria-hidden="true" />{VEREDITOS[v].rotulo}</li>
        ))}
      </ul>
    </div>
  );
}