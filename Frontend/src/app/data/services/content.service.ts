import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { API_URL } from '../../core/api.config';

export interface ContentSpell {
  id: string;
  slug: string;
  name: string;
  level: number;
  school: string | null;
  ritual: boolean;
  concentration: boolean;
  shortDescription: string | null;
  description: string | null;
}

const SCHOOLS: Record<string, string> = {
  ABJURATION: 'Abjuración', CONJURATION: 'Conjuración', DIVINATION: 'Adivinación', ENCHANTMENT: 'Encantamiento',
  EVOCATION: 'Evocación', ILLUSION: 'Ilusionismo', NECROMANCY: 'Nigromancia', TRANSMUTATION: 'Transmutación',
};
export const schoolName = (s: string | null) => (s ? SCHOOLS[s] ?? s : '');

/** Los resúmenes antiguos empiezan con la escuela ("Evocación (Ritual). …"): se quita porque ya se muestra aparte. */
const SCHOOL_PREFIX = /^(Abjuración|Adivinación|Conjuración|Encantamiento|Evocación|Ilusionismo|Nigromancia|Transmutación)\s*(\([^)]*\))?\.\s*/i;
export const cleanSummary = (text: string | null) => (text ? text.replace(SCHOOL_PREFIX, '') : text);

export interface ContentBackground {
  slug: string;
  name: string;
  legacyNames: string[];
  featOption: string | null;
  feat: { name: string; legacyNames: string[]; benefits: string[] } | null;
}

/** Contenido de juego desde /content (conjuros, clases...). Cachea cada lista pedida. */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private http = inject(HttpClient);
  private spellCache = new Map<string, Observable<ContentSpell[]>>();
  private backgrounds$?: Observable<ContentBackground[]>;

  backgrounds(): Observable<ContentBackground[]> {
    this.backgrounds$ ??= this.http.get<ContentBackground[]>(`${API_URL}/content/backgrounds`).pipe(shareReplay(1));
    return this.backgrounds$;
  }

  spellsForClass(classSlug: string): Observable<ContentSpell[]> {
    if (!this.spellCache.has(classSlug)) {
      const req = this.http
        .get<ContentSpell[]>(`${API_URL}/content/spells`, { params: { class: classSlug } })
        .pipe(map((list) => list.map(({ id, slug, name, level, school, ritual, concentration, shortDescription, description }) =>
          ({ id, slug, name, level, school, ritual, concentration, shortDescription: cleanSummary(shortDescription), description }))), shareReplay(1));
      this.spellCache.set(classSlug, req);
    }
    return this.spellCache.get(classSlug)!;
  }
}
