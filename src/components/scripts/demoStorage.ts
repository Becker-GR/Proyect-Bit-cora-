import { REGISTROS_DEMO_INICIALES, type RegistroDemo } from '../../data/demoCatalogo';

const CLAVE_STORAGE = 'bitacora-demo-registros';

/**
 * Carga los registros desde localStorage; si es la primera visita, inicializa con datos demo.
 */
export const cargarRegistrosDemo = (): RegistroDemo[] => {
	try {
		const raw = localStorage.getItem(CLAVE_STORAGE);
		if (raw === null) {
			localStorage.setItem(CLAVE_STORAGE, JSON.stringify(REGISTROS_DEMO_INICIALES));
			return [...REGISTROS_DEMO_INICIALES];
		}
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [...REGISTROS_DEMO_INICIALES];
	}
};

export const guardarRegistrosDemo = (registros: RegistroDemo[]) => {
	try {
		localStorage.setItem(CLAVE_STORAGE, JSON.stringify(registros));
	} catch {}
};

export const agregarRegistroDemo = (registro: RegistroDemo) => {
	const lista = cargarRegistrosDemo();
	guardarRegistrosDemo([registro, ...lista]);
};

export const actualizarRegistroDemo = (id: string, cambios: Partial<RegistroDemo>) => {
	const lista = cargarRegistrosDemo().map((item) =>
		item.id === id ? { ...item, ...cambios } : item
	);
	guardarRegistrosDemo(lista);
};

export const eliminarRegistroDemo = (id: string) => {
	const lista = cargarRegistrosDemo().filter((item) => item.id !== id);
	guardarRegistrosDemo(lista);
};

export const vaciarRegistrosDemo = () => {
	guardarRegistrosDemo([]);
};

export const restaurarRegistrosDemo = (): RegistroDemo[] => {
	const iniciales = [...REGISTROS_DEMO_INICIALES];
	guardarRegistrosDemo(iniciales);
	return iniciales;
};
