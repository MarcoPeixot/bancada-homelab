// Instalar, remover e procurar pacotes, igual para apt, dnf e pacman.
import { diz } from '../idioma.js';
import { erro } from './comandos/apoio.js';
import { instalaCom } from './nucleo.js';
import * as S from './sistema.js';

// o que o curl traz da internet: os endereços são os dos guias oficiais
const REPO_NVIDIA = 'nvidia.github.io/libnvidia-container/';
const EMULADOR = 'downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/';

export const BAIXAR = {
  'get.k3s.io/': diz(
    '#!/bin/sh\n# instala o k3s, um Kubernetes pequeno\n# (versão curta do simulador)\ninstalar-k3s "$K3S_URL" "$K3S_TOKEN"\n',
  ),
  'raw.githubusercontent.com/Homebrew/install/HEAD/install.sh': diz(
    '#!/bin/bash\n# Instalador do Homebrew (versão curta do simulador)\ninstalar-brew\n',
  ),
  [EMULADOR + 'aws-emulator_amd64.deb']: '!<arch>\ndebian-binary aws-emulator\n',
  [EMULADOR + 'aws-emulator-x86_64.rpm']: diz('(pacote rpm) aws-emulator\n'),
  [REPO_NVIDIA + 'gpgkey']: diz(
    '-----BEGIN PGP PUBLIC KEY BLOCK-----\n(chave da NVIDIA)\n-----END PGP PUBLIC KEY BLOCK-----\n',
  ),
  [REPO_NVIDIA + 'stable/deb/nvidia-container-toolkit.list']:
    'deb https://nvidia.github.io/libnvidia-container/stable/deb/$(ARCH) /\n',
  [REPO_NVIDIA + 'stable/rpm/nvidia-container-toolkit.repo']:
    '[nvidia-container-toolkit]\nname=nvidia-container-toolkit\nbaseurl=https://nvidia.github.io/libnvidia-container/stable/rpm/$basearch\nenabled=1\n',
  'tailscale.com/install.sh': diz(
    '#!/bin/sh\n# This script detects the current operating system, and installs Tailscale.\n# (versão curta do simulador)\ninstalar-tailscale\n',
  ),
  'astral.sh/uv/install.sh': diz(
    '#!/bin/sh\n# instala o uv, que roda programas em Python sem mexer no sistema\n# (versão curta do simulador)\ninstalar-uv\n',
  ),
};

export const INSTALADOR = diz(
  '#!/bin/sh\n# This script installs Ollama on Linux.\n# (versão curta do simulador)\ninstalar-ollama\n',
);

// ---- pacotes
export const REINICIAR = diz(
  'O driver está no disco, mas só entra em uso quando o sistema liga. Falta reiniciar: sudo reboot',
);

/**
 * Instala os pacotes pedidos pelo nome, com as falhas de cada distribuição. Devolve { chaves } ou
 * um erro pronto.
 */
/** O que não está no repositório da distribuição: vem de um arquivo baixado ou de outra loja. */
const foraDoRepo = (s, k) =>
  k === 'aws-emulator' ||
  (k === 'aws-cli' && s.distro === 'ubuntu') ||
  (k === 'tailscale' && s.distro !== 'arch');

export function resolver(c, nomes, naoAchei) {
  const { s } = c;
  const d = S.distro(s);
  const chaves = [];
  for (const n of nomes) {
    if (/\.(deb|rpm)$/.test(n)) {
      const web = n.replace(/^https?:\/\//, '');
      const t = web !== n ? BAIXAR[web] : n.includes('/') ? c.ler(S.caminho(s, n)) : null;
      if (t == null) {
        return erro(
          d.ger === 'apt'
            ? n.includes('/')
              ? `E: Unsupported file ${n} given on commandline`
              : naoAchei(n)
            : `Failed to access RPM "${n}": No such file or directory`,
          n.includes('/')
            ? diz('O arquivo não está aí. Confira com ls se o download terminou.')
            : diz`Para instalar um arquivo desta pasta, comece com ./ : ./${n}`,
          100,
        );
      }
      if (!/aws-emulator/.test(t) || n.endsWith('.deb') !== (d.ger === 'apt')) {
        return erro(
          `E: Invalid archive signature: ${n}`,
          d.ger === 'apt'
            ? diz('O Ubuntu e o Debian usam pacotes .deb.')
            : diz('O Fedora usa pacotes .rpm.'),
          100,
        );
      }
      chaves.push('aws-emulator');
      continue;
    }
    if (foraDoRepo(s, S.chavePacote(s, n)) || (n === 'awscli' && s.distro === 'ubuntu')) {
      return erro(
        naoAchei(n),
        /emulator/.test(n)
          ? diz(
              'Ele não está na loja do sistema. Baixe o pacote no site da AWS e instale o arquivo.',
            )
          : n === 'tailscale'
            ? diz(
                'Ele não está na loja do sistema. O instalador oficial soma o repositório certo: curl -fsSL https://tailscale.com/install.sh | sh',
              )
            : diz(
                'No Ubuntu 24.04 o comando aws vem pela loja snap: sudo snap install aws-cli --classic',
              ),
        100,
      );
    }
    const k = S.chavePacote(s, n);
    const outra =
      Object.values(S.DISTROS)
        .flatMap(x => Object.entries(x.nomes))
        .find(([, v]) => v === n)?.[0] ?? (Object.hasOwn(S.PACOTES, n) ? n : null);
    if (!k) {
      return erro(
        naoAchei(n),
        outra && S.nomePacote(s, outra) !== n
          ? diz`No ${d.curto} esse pacote tem outro nome: ${S.nomePacote(s, outra)}.`
          : diz`Este simulador tem: ${Object.keys(S.PACOTES)
              .filter(x => !foraDoRepo(s, x))
              .map(x => S.nomePacote(s, x))
              .join(', ')}.`,
        100,
      );
    }
    if (d.ger === 'apt' && !s.apt) {
      return erro(
        naoAchei(n),
        diz('O sistema novo ainda não baixou a lista de programas. Rode sudo apt update antes.'),
        100,
      );
    }
    if (
      s.distro === 'debian' &&
      ['driver', 'steam'].includes(k) &&
      !/\bnon-free(\s|$)/m.test(s.fontes ?? '')
    ) {
      return erro(
        naoAchei(n),
        diz(
          "Esse programa não é livre, e o Debian só mostra se você pedir. Libere com: sudo sed -i 's/main/main contrib non-free/' /etc/apt/sources.list e depois sudo apt update.",
        ),
        100,
      );
    }
    if (s.distro === 'fedora' && ['driver', 'steam'].includes(k) && !s.rpmfusion) {
      return erro(
        naoAchei(n),
        diz`Esse programa fica no RPM Fusion, um repositório à parte. Libere com: sudo dnf install -y ${S.LINK_RPMFUSION}`,
      );
    }
    if (s.distro === 'arch' && k === 'steam' && !/^\[multilib\]/m.test(s.fontes ?? '')) {
      return erro(
        naoAchei(n),
        diz(
          "A Steam está no repositório multilib, que vem comentado. Libere com: sudo sed -i '/\\[multilib\\]/,/Include/s/^#//' /etc/pacman.conf e depois sudo pacman -Sy.",
        ),
      );
    }
    if (
      k === 'nvidia-container-toolkit' &&
      s.distro !== 'arch' &&
      !(
        d.ger === 'apt'
          ? (s.fontes ?? '')
          : Object.keys(s.arquivos)
              .filter(p => p.startsWith('/etc/yum.repos.d/'))
              .map(p => s.arquivos[p])
              .join()
      ).includes('libnvidia-container')
    ) {
      return erro(
        naoAchei(n),
        diz`Ele vem do repositório da NVIDIA, que não está na lista de fábrica.${d.ger === 'apt' ? diz(' Some o repositório e rode sudo apt update de novo.') : ''}`,
        100,
      );
    }
    if (s.distro === 'arch' && !s.apt) {
      return erro(
        naoAchei(n),
        diz('Falta baixar a lista de programas. Rode sudo pacman -Sy antes.'),
      );
    }
    chaves.push(k);
  }
  if (s.cheio) {
    return erro(
      d.ger === 'apt'
        ? "E: You don't have enough free space in /var/cache/apt/archives/."
        : 'Error: Transaction test error: No space left on device',
      diz('O disco encheu. Veja com df -h.'),
      100,
    );
  }
  return { chaves, novos: chaves.filter((k, i) => !S.tem(s, k) && chaves.indexOf(k) === i) };
}

export function depoisDeInstalar(c, novos) {
  const { s, m } = c;
  const d = S.distro(s);
  const servicos = novos.map(k => S.PACOTES[k].servico).filter(Boolean);
  for (const k of novos) S.instalarPacote(s, k);
  if (d.liga) {
    for (const n of servicos) {
      s.servicos[n].auto = true;
      S.subir(s, m, n);
    }
  }
  c.arrumar();
  const falhou = servicos.find(n => s.servicos[n].falha);
  if (novos.includes('driver')) return REINICIAR;
  if (falhou) {
    return diz`O ${falhou} foi instalado, mas não conseguiu subir. Veja o motivo com: systemctl status ${falhou}`;
  }
  return !d.liga && servicos.length
    ? diz`No ${d.curto}, instalar não liga o serviço. Ligue agora e em toda partida com: sudo systemctl enable --now ${servicos[0]}`
    : undefined;
}

export function removerPacotes(c, nomes, naoAchei) {
  const chaves = nomes.map(n => S.chavePacote(c.s, n));
  const i = chaves.findIndex(k => !k || !S.tem(c.s, k));
  if (i >= 0) return erro(naoAchei(nomes[i]));
  for (const k of chaves) {
    const n = S.PACOTES[k].servico;
    if (n && c.s.servicos[n]) {
      S.descer(c.s, n);
      delete c.s.servicos[n];
    }
    if (k === 'driver') c.s.driver = c.s.driverAtivo = false;
    c.s.pacotes = c.s.pacotes.filter(x => x !== k);
  }
  c.arrumar();
  return null;
}

export const procurar = (c, t) =>
  Object.keys(S.PACOTES)
    .filter(k => S.nomePacote(c.s, k).includes(t ?? ''))
    .map(k => S.nomePacote(c.s, k));

export const soApt = f => (a, c) =>
  S.distro(c.s).ger === 'apt'
    ? f(a, c)
    : naoExiste(
        c,
        c.nome,
        diz`O ${c.nome} é do Ubuntu e do Debian. No ${S.distro(c.s).curto}, instale com: ${instalaCom(c.s, 'nginx').replace(' nginx', diz(' programa'))}`,
      );

export const so = (d, f) => (a, c) =>
  S.distro(c.s).ger === d
    ? f(a, c)
    : naoExiste(
        c,
        c.nome,
        diz`O ${c.nome} é de outra família de Linux. No ${S.distro(c.s).curto}, instale com: ${instalaCom(c.s, 'nginx').replace(' nginx', diz(' programa'))}`,
      );

export function naoExiste(c, nome, dica) {
  return erro(
    c.s.distro === 'macos'
      ? `zsh: command not found: ${nome}`
      : c.s.distro === 'ubuntu'
        ? `${nome}: command not found`
        : `${S.shell(c.s)}: ${nome}: command not found${S.janela(c.s) ? '...' : ''}`,
    dica,
    127,
  );
}
