/** Ícones disponíveis para categorias e itens do simulador (chave gravada no banco). */
import {
  AirVent, Archive, Armchair, Baby, BedDouble, BedSingle, Bike, BookOpen, Box, Boxes, Briefcase, Circle,
  CookingPot, Dumbbell, FileBox, Flower2, Frame, Guitar, Lamp, LampDesk, LibraryBig, Luggage, Microwave,
  Monitor, Package, PackageOpen, Palette, Printer, Refrigerator, RockingChair, Ruler, Shirt, Sofa, Table2,
  Trees, Tv, Utensils, WashingMachine, Waves, Wrench, type LucideIcon,
} from 'lucide-react';

export const ICONS: Record<string, { label: string; Icon: LucideIcon }> = {
  caixa: { label: 'Caixa', Icon: Package },
  'caixa-aberta': { label: 'Caixa aberta', Icon: PackageOpen },
  caixas: { label: 'Caixas', Icon: Boxes },
  volume: { label: 'Volume', Icon: Box },
  sofa: { label: 'Sofá', Icon: Sofa },
  poltrona: { label: 'Poltrona', Icon: Armchair },
  cadeira: { label: 'Cadeira', Icon: RockingChair },
  mesa: { label: 'Mesa', Icon: Table2 },
  tv: { label: 'Televisor', Icon: Tv },
  estante: { label: 'Estante', Icon: LibraryBig },
  luminaria: { label: 'Luminária', Icon: Lamp },
  quadro: { label: 'Quadro ou espelho', Icon: Frame },
  'cama-casal': { label: 'Cama de casal', Icon: BedDouble },
  'cama-solteiro': { label: 'Cama de solteiro', Icon: BedSingle },
  roupas: { label: 'Roupas', Icon: Shirt },
  bebe: { label: 'Bebê', Icon: Baby },
  geladeira: { label: 'Geladeira', Icon: Refrigerator },
  fogao: { label: 'Cozinha', Icon: CookingPot },
  talheres: { label: 'Utensílios', Icon: Utensils },
  'micro-ondas': { label: 'Micro-ondas', Icon: Microwave },
  'maquina-lavar': { label: 'Máquina de lavar', Icon: WashingMachine },
  climatizador: { label: 'Climatizador', Icon: AirVent },
  escritorio: { label: 'Escritório', Icon: Briefcase },
  escrivaninha: { label: 'Escrivaninha', Icon: LampDesk },
  arquivo: { label: 'Arquivo', Icon: Archive },
  documentos: { label: 'Documentos', Icon: FileBox },
  impressora: { label: 'Impressora', Icon: Printer },
  monitor: { label: 'Monitor', Icon: Monitor },
  livros: { label: 'Livros', Icon: BookOpen },
  bicicleta: { label: 'Bicicleta', Icon: Bike },
  instrumento: { label: 'Instrumento musical', Icon: Guitar },
  ferramentas: { label: 'Ferramentas', Icon: Wrench },
  mala: { label: 'Mala', Icon: Luggage },
  prancha: { label: 'Prancha', Icon: Waves },
  pneu: { label: 'Pneu ou cilindro', Icon: Circle },
  esporte: { label: 'Esporte', Icon: Dumbbell },
  atelie: { label: 'Ateliê', Icon: Palette },
  jardim: { label: 'Varanda e jardim', Icon: Flower2 },
  externo: { label: 'Área externa', Icon: Trees },
  medida: { label: 'Peça comprida', Icon: Ruler },
};

export const isIcon = (key: string) => Object.hasOwn(ICONS, key);

interface Props { icon?: string; image?: string | null; size?: number }

/** Mostra a imagem cadastrada ou, na falta dela, o ícone (padrão: caixa). */
export function SimVisual({ icon = '', image = null, size = 22 }: Props) {
  if (image) return <img src={image} alt="" width={size * 2} height={size * 2} loading="lazy" className="sim-visual-img" />;
  const { Icon } = isIcon(icon) ? ICONS[icon] : ICONS.caixa;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}
