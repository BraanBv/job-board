/** Forma común de una vacante, venga de donde venga. */
export interface VacanteScrapeada {
  fuente: string;
  idExterno: string;
  titulo: string;
  url: string;
  empresa?: string;
  ubicacion?: string;
  salario?: string;
  descripcion?: string;
  habilidades?: string[];
  publicada?: string;
}

export interface Scraper {
  /** Nombre corto que se guarda en la columna `fuente`. */
  fuente: string;

  /**
   * Cómo se detecta que una vacante ya se cubrió:
   * - "desaparece": la fuente la quita del listado (Computrabajo). Se borra si
   *   no aparece en una corrida completa.
   * - "caduca": la fuente nunca la quita (Facebook). Se borra después de N días.
   */
  vigencia: { tipo: "desaparece" } | { tipo: "caduca"; dias: number };

  /** Trae el listado actual de vacantes. */
  obtener(): Promise<VacanteScrapeada[]>;

  /**
   * Opcional: completa datos que solo están en la página de detalle.
   * Solo se llama para vacantes nuevas, para no saturar la fuente.
   */
  completarDetalle?(vacante: VacanteScrapeada): Promise<VacanteScrapeada>;
}
