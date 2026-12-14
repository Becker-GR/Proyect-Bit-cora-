export interface EstadoDemo {
	configurada: boolean;
	expiraEnMs: number | null;
	expirada: boolean;
}

/**
 * Lee DEMO_EXPIRA_AT desde variables de entorno para controlar el acceso temporal de 24 horas.
 * Si no está definida, la demo permanece activa para pruebas locales sin bloqueo automático.
 */
export const obtenerEstadoDemo = (): EstadoDemo => {
	const raw = (
		import.meta.env?.DEMO_EXPIRA_AT ||
		process.env.DEMO_EXPIRA_AT ||
		''
	).trim();

	if (!raw) {
		return {
			configurada: false,
			expiraEnMs: null,
			expirada: false,
		};
	}

	const expiraEnMs = Date.parse(raw);
	if (Number.isNaN(expiraEnMs)) {
		return {
			configurada: false,
			expiraEnMs: null,
			expirada: false,
		};
	}

	return {
		configurada: true,
		expiraEnMs,
		expirada: Date.now() >= expiraEnMs,
	};
};
