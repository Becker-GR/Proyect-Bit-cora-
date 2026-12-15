export interface OpcionSucursal {
	value: string;
	label: string;
}

/** Catálogo fijo de sucursales mostrado en el formulario y en los filtros de bitácora. */
export const SUCURSALES: OpcionSucursal[] = [
	{ value: '209', label: 'Suc. 209' },
	{ value: 'Suc. Constituyentes', label: 'Suc. Constituyentes' },
	{ value: 'Suc. Cedis', label: 'Suc. Cedis' },
	{ value: 'Suc. R. Viejo', label: 'Suc. R. Viejo' },
	{ value: 'Suc. Reg. 99', label: 'Suc. Reg. 99' },
	{ value: 'Suc. AV. Colosio', label: 'Suc. AV. Colosio' },
	{ value: 'Suc. Mérida Yuc.', label: 'Suc. Mérida Yuc.' },
	{ value: 'Suc. Tizimín Yuc.', label: 'Suc. Tizimín Yuc.' },
];
