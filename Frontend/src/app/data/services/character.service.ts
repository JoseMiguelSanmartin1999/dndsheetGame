import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/api.config';

export interface Character {
  id?: string;
  userId: string;
  name: string;
  class: string;
  race: string;
  level: number;
  avatar: string;
  hp: number;
  currentHp?: number;
  stats: {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
  };
  baseStats: {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
  };
  backgroundStatsAllocation: {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
  };
  background: string;
  originLineage?: string;
  subclass?: string;
  classSkills: string[];
  skilledFeatSelection?: string[];
  preparedSpells?: string[];
  warlockInvocations?: string[];
  sorcererMetamagic?: string[];
  clericDivineOrder?: string;
  druidPrimalOrder?: string;
  rangerFeyGift?: string;
  rangerPrimalCompanion?: string;
  magicInitiateClass?: string;
  magicInitiateAbility?: string;
  magicInitiateCantrips?: string[];
  magicInitiateSpell?: string;
  heroicInspiration?: boolean;
  history: string;
  physicalDesc: string;
  height: number;
  sizeClass: string;
  personalNotes?: string;
  /** { nombreObjeto: cantidad } */
  inventory?: Record<string, number>;
  /** Objetos equipados (armas, armadura y escudo). */
  equipped?: string[];
  levelingMode?: 'xp' | 'hito';
  xp?: number;
  weapons?: string[];
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CharacterService {
  private apiUrl = `${API_URL}/characters`;

  constructor(private http: HttpClient) {}

  /** Personajes del usuario de la sesión (el servidor lo identifica por el token). */
  getCharacters(): Observable<Character[]> {
    return this.http.get<Character[]>(this.apiUrl);
  }

  getCharacterById(id: string): Observable<Character> {
    return this.http.get<Character>(`${this.apiUrl}/${id}`);
  }

  createCharacter(character: Character): Observable<Character> {
    return this.http.post<Character>(this.apiUrl, character);
  }

  updateCharacter(id: string, character: Partial<Character>): Observable<Character> {
    return this.http.put<Character>(`${this.apiUrl}/${id}`, character);
  }

  deleteCharacter(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
