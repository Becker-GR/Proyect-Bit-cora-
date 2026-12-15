export interface RegistroBitacoraForm {
	fecha: string;
	sucursal: string;
	area: string;
	persona: string;
	tipoEquipo: string;
	marcaModelo: string;
	serie: string;
	tipoServicio: string;
	estatus: string;
}

interface DatosLlenadoTarjeta {
	registro: RegistroBitacoraForm;
	descripcion: string;
	fotoActualDataUrl: string;
	evidenciaUrl?: string | null;
	perfilTecnico?: string | null;
	esNueva: boolean;
}

const ESTILOS_ESTATUS: Record<string, { badge: string; dot: string }> = {
	concluido: {
		badge: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
		dot: 'bg-emerald-400',
	},
	concluidos: {
		badge: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
		dot: 'bg-emerald-400',
	},
	'en proceso': {
		badge: 'border-indigo-400/40 bg-indigo-400/10 text-indigo-300',
		dot: 'bg-indigo-400',
	},
	pendiente: {
		badge: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
		dot: 'bg-amber-400',
	},
	pendientes: {
		badge: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
		dot: 'bg-amber-400',
	},
};

const CLAVES_EQUIPO: Array<[string, string]> = [
	['laptop', 'laptop'],
	['servidor', 'servidor'],
	['impresora', 'impresora'],
	['otro', 'otro'],
];

/**
 * Rellena o actualiza en el DOM los campos, iconos, estatus, evidencia y descripción de una tarjeta.
 */
export const llenarTarjeta = (
	objetivo: ParentNode,
	{ registro, descripcion, fotoActualDataUrl, evidenciaUrl, perfilTecnico, esNueva }: DatosLlenadoTarjeta
) => {
	const setSlot = (slot: string, texto: string) => {
		const el = objetivo.querySelector(`[data-slot="${slot}"]`);
		if (el) el.textContent = texto;
	};

	const setSlotOpcional = (slot: string, valor: string, respaldo: string, claseValor?: string) => {
		const el = objetivo.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
		if (!el) return;
		const limpio = valor.trim();
		el.textContent = limpio || respaldo;
		if (limpio) {
			delete el.dataset.vacio;
			el.classList.remove('italic', 'text-slate-400/80');
			if (claseValor) el.classList.add(claseValor);
		} else {
			el.dataset.vacio = '1';
			el.classList.add('italic', 'text-slate-400/80');
			if (claseValor) el.classList.remove(claseValor);
		}
	};

	setSlot('fecha', registro.fecha);
	setSlot('sucursal', registro.sucursal);
	setSlot('area', registro.area);
	setSlotOpcional('persona', registro.persona, 'Desconocido');
	setSlot('tipoEquipo', registro.tipoEquipo);
	setSlot('marcaModelo', registro.marcaModelo);
	setSlotOpcional('serie', registro.serie, 'Sin datos', 'text-slate-300');
	setSlot('tipoServicio', registro.tipoServicio);
	setSlot('estatusTexto', registro.estatus);

	if (perfilTecnico) {
		setSlot('perfilTecnico', perfilTecnico);
		if (esNueva) {
			const avatarEl = objetivo.querySelector<HTMLImageElement>('[data-slot="avatarTecnico"]');
			const sidebarAvatar = document.getElementById('perfil-avatar-img') as HTMLImageElement | null;
			if (avatarEl && sidebarAvatar && !sidebarAvatar.classList.contains('hidden') && sidebarAvatar.src) {
				avatarEl.src = sidebarAvatar.src;
				avatarEl.alt = perfilTecnico;
				avatarEl.classList.remove('hidden');
			}
		}
	}

	const tipoLower = registro.tipoEquipo.toLowerCase().trim();
	const claveEquipo = CLAVES_EQUIPO.find(([sub]) => tipoLower.includes(sub))?.[1] || 'pc';

	objetivo.querySelectorAll<HTMLElement>('[data-equipo-icon]').forEach((icono) => {
		icono.classList.toggle('hidden', icono.dataset.equipoIcon !== claveEquipo);
	});

	const estatusKey = registro.estatus.toLowerCase().trim();
	const estilo = ESTILOS_ESTATUS[estatusKey] || ESTILOS_ESTATUS.concluido;

	const badgeEl = objetivo.querySelector<HTMLElement>('[data-slot="estatusBadge"]');
	const dotEl = objetivo.querySelector<HTMLElement>('[data-slot="estatusDot"]');
	if (badgeEl && dotEl) {
		badgeEl.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] 2xl:text-xs font-medium border ${estilo.badge}`;
		dotEl.className = `w-1.5 h-1.5 rounded-full ${estilo.dot}`;
	}

	const evidenciaEl = objetivo.querySelector<HTMLElement>('[data-slot="evidencia"]');
	if (evidenciaEl) {
		const urlFinal = evidenciaUrl || fotoActualDataUrl;
		if (urlFinal) {
			evidenciaEl.innerHTML = `<img src="${urlFinal}" alt="Evidencia" loading="lazy" class="w-full h-full object-cover" />`;
		} else {
			evidenciaEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-tema/80"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`;
		}
	}

	const tarjetaEl = objetivo instanceof HTMLElement ? objetivo : objetivo.querySelector<HTMLElement>('.tarjeta-registro');
	if (tarjetaEl) {
		tarjetaEl.dataset.descripcion = descripcion;
	}

	const btnDesc = objetivo.querySelector<HTMLElement>('.btn-ver-descripcion');
	if (btnDesc) {
		const tieneDesc = Boolean(descripcion);
		btnDesc.classList.toggle('text-tema', tieneDesc);
		btnDesc.classList.toggle('text-slate-400/45', !tieneDesc);
		btnDesc.title = tieneDesc ? 'Ver descripción' : 'Sin descripción';
	}
};
