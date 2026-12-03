import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Character, CharacterService } from '../../data/services/character.service';
import { ContentService, ContentSpell, schoolName } from '../../data/services/content.service';
import { getSpellcastingProfile, pendingChoices, SpellcastingProfile } from '../../core/rules/spellcasting';
import { apiErrorMessage } from '../../core/api-error';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Grimorio del personaje: muestra sus trucos y conjuros preparados y deja
 * elegirlos de la lista de su clase, con los límites de su nivel.
 */
@Component({
  selector: 'app-spellbook-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section *ngIf="profile" class="grimorio" aria-labelledby="grimorio-titulo">
      <header class="grimorio-cabecera">
        <h3 id="grimorio-titulo">Conjuros</h3>
        <ul class="contadores">
          <li *ngIf="profile.cantrips > 0" [class.lleno]="counts.cantripsLeft === 0">
            Trucos <strong>{{ counts.cantripsChosen }}/{{ profile.cantrips }}</strong>
          </li>
          <li [class.lleno]="counts.preparedLeft === 0">
            Preparados <strong>{{ counts.preparedChosen }}/{{ profile.prepared }}</strong>
          </li>
          <li>Hasta nivel <strong>{{ profile.maxSpellLevel }}</strong></li>
        </ul>
      </header>

      <p *ngIf="loadError" class="aviso aviso-error" role="alert">{{ loadError }}</p>

      <!-- Aviso de lo que se puede añadir al subir de nivel -->
      <div *ngIf="!editing && (counts.cantripsLeft > 0 || counts.preparedLeft > 0)" class="aviso aviso-arcano pendiente">
        <span>Con tu nivel {{ character.level }} puedes {{ pendingText() }}.</span>
        <button type="button" class="btn-hierro" (click)="startEditing()">Elegir conjuros</button>
      </div>
      <p *ngIf="counts.cantripsOver > 0 || counts.preparedOver > 0" class="aviso aviso-error">
        Tienes más conjuros de los que permite tu nivel. Quita {{ overText() }}.
      </p>

      <!-- Vista: conjuros elegidos -->
      <ng-container *ngIf="!editing">
        <div *ngFor="let group of chosenGroups()" class="grupo">
          <h4>{{ group.label }}</h4>
          <ul class="lista">
            <li *ngFor="let spell of group.spells">
              <button type="button" class="conjuro" (click)="toggleOpen(spell.name)" [attr.aria-expanded]="isOpen(spell.name)">
                <span class="conjuro-nombre">{{ spell.name }}</span>
                <span class="etiquetas">
                  <span *ngIf="group.label !== 'Otros'" class="nivel">{{ spell.level === 0 ? 'Truco' : 'Nivel ' + spell.level }}</span>
                  <span *ngIf="spell.school">{{ school(spell.school) }}</span>
                  <span *ngIf="spell.concentration" title="Requiere concentración">Concentración</span>
                  <span *ngIf="spell.ritual">Ritual</span>
                </span>
              </button>
              <p *ngIf="isOpen(spell.name)" class="descripcion">{{ spell.description || spell.shortDescription || 'Sin descripción todavía.' }}</p>
            </li>
          </ul>
        </div>
        <p *ngIf="selected.length === 0" class="vacio">Aún no has elegido conjuros.</p>
        <button *ngIf="selected.length > 0" type="button" class="btn-hierro cambiar" (click)="startEditing()">Cambiar conjuros</button>
      </ng-container>

      <!-- Edición -->
      <div *ngIf="editing" class="editor">
        <div class="pestanas" role="tablist" aria-label="Nivel de conjuro">
          <button
            *ngFor="let lvl of levels()"
            type="button"
            role="tab"
            [attr.aria-selected]="activeLevel === lvl"
            [class.activa]="activeLevel === lvl"
            (click)="activeLevel = lvl"
          >
            {{ lvl === 0 ? 'Trucos' : 'Nivel ' + lvl }}
            <small>{{ countAt(lvl) }}</small>
          </button>
        </div>

        <label class="buscar">
          <span class="sr">Buscar conjuro</span>
          <input type="search" placeholder="Buscar por nombre…" [value]="query" (input)="query = $any($event.target).value" />
        </label>

        <p class="regla">
          {{ activeLevel === 0
            ? 'Trucos: te quedan ' + counts.cantripsLeft + ' por elegir.'
            : 'Conjuros preparados: te quedan ' + counts.preparedLeft + ' por elegir, de cualquier nivel hasta el ' + profile.maxSpellLevel + '.' }}
        </p>

        <ul class="catalogo">
          <li *ngFor="let spell of visibleSpells()" [class.elegido]="isSelected(spell.name)">
            <label>
              <input
                type="checkbox"
                [checked]="isSelected(spell.name)"
                [disabled]="!isSelected(spell.name) && isFull(spell.level)"
                (change)="toggle(spell)"
              />
              <span class="catalogo-texto">
                <span class="conjuro-nombre">{{ spell.name }} <span class="nivel">{{ spell.level === 0 ? 'Truco' : 'Nivel ' + spell.level }}</span></span>
                <span class="breve">{{ spell.shortDescription }}</span>
              </span>
            </label>
          </li>
          <li *ngIf="visibleSpells().length === 0" class="vacio">No hay conjuros que coincidan.</li>
        </ul>

        <div *ngIf="unknownSelected().length" class="otros">
          <h4>Otros conjuros guardados</h4>
          <p class="regla">No están en la lista de tu clase. Puedes quitarlos.</p>
          <ul class="lista">
            <li *ngFor="let name of unknownSelected()" class="otro">
              <span>{{ name }}</span>
              <button type="button" class="btn-hierro" (click)="remove(name)">Quitar</button>
            </li>
          </ul>
        </div>

        <p *ngIf="saveError" class="aviso aviso-error" role="alert">{{ saveError }}</p>
        <div class="acciones">
          <button type="button" class="btn-hierro" (click)="cancel()">Cancelar</button>
          <button type="button" class="btn-forja" (click)="save()" [disabled]="saving">{{ saving ? 'Guardando…' : 'Guardar conjuros' }}</button>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .grimorio { background: var(--color-fragua); border: 1px solid color-mix(in srgb, var(--color-arcano) 28%, transparent); box-shadow: inset 0 2px 0 color-mix(in srgb, var(--color-arcano) 55%, transparent); border-radius: 10px; padding: 1.1rem 1.2rem 1.25rem; display: grid; gap: 0.9rem; font-size: 0.95rem; }
    .grimorio-cabecera { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem 1rem; }
    h3 { font-family: var(--font-serif); font-weight: 700; font-size: 1.5rem; margin: 0; color: var(--color-pergamino); }
    h4 { font-family: var(--font-serif); font-weight: 600; font-size: 1.1rem; margin: 0 0 0.4rem; color: var(--color-arcano); }
    .contadores { list-style: none; display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0; padding: 0; }
    .contadores li { background: var(--color-yunque); border-radius: 999px; padding: 0.2rem 0.7rem; color: var(--color-ceniza); }
    .contadores strong { color: var(--color-pergamino); font-variant-numeric: tabular-nums; }
    .contadores li.lleno strong { color: #9fd8a9; }
    .pendiente { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem; }
    .lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.3rem; }
    .conjuro { width: 100%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.25rem 0.75rem; text-align: left; background: var(--color-yunque); border: 1px solid transparent; border-radius: 6px; padding: 0.5rem 0.7rem; color: var(--color-pergamino); font: inherit; cursor: pointer; }
    .conjuro:hover { border-color: color-mix(in srgb, var(--color-arcano) 55%, transparent); }
    .conjuro-nombre { font-weight: 700; }
    .etiquetas { display: flex; gap: 0.35rem; color: var(--color-ceniza); font-size: 0.85rem; }
    .etiquetas > span + span::before { content: '·'; margin-right: 0.35rem; }
    .nivel { display: inline-block; font-size: 0.8rem; font-weight: 700; color: var(--color-hollin); background: var(--color-arcano); border-radius: 999px; padding: 0 0.5rem; margin-left: 0.15rem; }
    .etiquetas > .nivel + span::before { content: none; }
    .descripcion { margin: 0.3rem 0 0.4rem; padding: 0 0.7rem; color: var(--color-neutral-300); line-height: 1.5; white-space: pre-line; }
    .vacio { color: var(--color-ceniza); margin: 0; }
    .cambiar { justify-self: start; }
    .editor { display: grid; gap: 0.75rem; }
    .pestanas { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .pestanas button { background: var(--color-yunque); border: 1px solid color-mix(in srgb, var(--color-pergamino) 12%, transparent); color: var(--color-ceniza); border-radius: 6px; padding: 0.35rem 0.7rem; font: inherit; cursor: pointer; }
    .pestanas button.activa { color: var(--color-pergamino); border-color: var(--color-arcano); background: color-mix(in srgb, var(--color-arcano) 16%, var(--color-yunque)); }
    .pestanas small { margin-left: 0.3rem; color: var(--color-arcano); }
    .buscar input { width: 100%; background: var(--color-yunque); color: var(--color-pergamino); border: 1px solid color-mix(in srgb, var(--color-pergamino) 14%, transparent); border-radius: 6px; padding: 0.55rem 0.75rem; font: inherit; }
    .regla { margin: 0; color: var(--color-ceniza); }
    .catalogo { list-style: none; margin: 0; padding: 0.25rem; display: grid; gap: 0.25rem; max-height: 26rem; overflow-y: auto; border: 1px solid color-mix(in srgb, var(--color-pergamino) 10%, transparent); border-radius: 8px; }
    .catalogo label { display: flex; gap: 0.7rem; align-items: flex-start; padding: 0.5rem 0.6rem; border-radius: 6px; cursor: pointer; }
    .catalogo label:hover { background: var(--color-yunque); }
    .catalogo li.elegido label { background: color-mix(in srgb, var(--color-arcano) 13%, var(--color-yunque)); }
    .catalogo input { margin-top: 0.25rem; width: 1.1rem; height: 1.1rem; accent-color: var(--color-arcano); flex: none; }
    .catalogo input:disabled + .catalogo-texto { opacity: 0.5; }
    .catalogo-texto { display: grid; gap: 0.1rem; }
    .breve { color: var(--color-ceniza); font-size: 0.9rem; line-height: 1.4; }
    .otro { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; background: var(--color-yunque); border-radius: 6px; padding: 0.4rem 0.6rem; }
    .acciones { display: flex; justify-content: flex-end; gap: 0.6rem; flex-wrap: wrap; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  `],
})
export class SpellbookPanelComponent implements OnChanges {
  @Input({ required: true }) character!: Character;
  @Output() spellsChange = new EventEmitter<string[]>();

  private content = inject(ContentService);
  private characters = inject(CharacterService);
  // La app no usa zone.js: tras una respuesta HTTP hay que pedir el repintado.
  private cdr = inject(ChangeDetectorRef);

  profile: SpellcastingProfile | null = null;
  catalog: ContentSpell[] = [];
  selected: string[] = [];
  editing = false;
  activeLevel = 0;
  query = '';
  open = new Set<string>();
  loadError = '';
  saveError = '';
  saving = false;
  counts = { cantripsChosen: 0, preparedChosen: 0, cantripsLeft: 0, preparedLeft: 0, cantripsOver: 0, preparedOver: 0 };
  private loadedFor = '';

  readonly school = schoolName;

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['character'] || !this.character) return;
    this.profile = getSpellcastingProfile(this.character.class, this.character.subclass, this.character.level);
    if (!this.editing) this.selected = [...(this.character.preparedSpells ?? [])];
    if (!this.profile) return;
    if (this.loadedFor !== this.profile.listClass) {
      this.loadedFor = this.profile.listClass;
      this.content.spellsForClass(this.profile.listClass).subscribe({
        next: (list) => {
          this.catalog = list;
          this.loadError = '';
          this.recount();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.loadError = apiErrorMessage(err, 'No se pudo cargar la lista de conjuros. Comprueba que el servidor está en marcha.');
          this.cdr.markForCheck();
        },
      });
    }
    if (this.activeLevel > this.profile.maxSpellLevel) this.activeLevel = 0;
    this.recount();
  }

  levels(): number[] {
    if (!this.profile) return [];
    const first = this.profile.cantrips > 0 ? 0 : 1;
    return Array.from({ length: this.profile.maxSpellLevel - first + 1 }, (_, i) => first + i);
  }

  private find(name: string): ContentSpell | undefined {
    const n = norm(name);
    return this.catalog.find((s) => norm(s.name) === n);
  }

  /** Nivel de cada conjuro elegido; los desconocidos cuentan como preparados de nivel 1. */
  private chosenLevels() {
    return this.selected.map((name) => ({ level: this.find(name)?.level ?? 1 }));
  }

  private recount() {
    if (this.profile) this.counts = pendingChoices(this.profile, this.chosenLevels());
  }

  chosenGroups(): { label: string; spells: ContentSpell[] }[] {
    const known = this.selected.map((n) => this.find(n)).filter((s): s is ContentSpell => !!s);
    const levels = [...new Set(known.map((s) => s.level))].sort((a, b) => a - b);
    const groups = levels.map((lvl) => ({
      label: lvl === 0 ? 'Trucos' : `Nivel ${lvl}`,
      spells: known.filter((s) => s.level === lvl).sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }));
    const unknown = this.unknownSelected();
    if (unknown.length) {
      groups.push({
        label: 'Otros',
        spells: unknown.map((name) => ({ id: name, slug: name, name, level: 1, school: null, ritual: false, concentration: false, shortDescription: null, description: null })),
      });
    }
    return groups;
  }

  unknownSelected(): string[] {
    return this.catalog.length ? this.selected.filter((n) => !this.find(n)) : [];
  }

  visibleSpells(): ContentSpell[] {
    const q = norm(this.query);
    return this.catalog.filter((s) => s.level === this.activeLevel && (!q || norm(s.name).includes(q)));
  }

  countAt(level: number): number {
    return this.selected.filter((n) => (this.find(n)?.level ?? -1) === level).length;
  }

  isSelected(name: string): boolean {
    const n = norm(name);
    return this.selected.some((s) => norm(s) === n);
  }

  isFull(level: number): boolean {
    return level === 0 ? this.counts.cantripsLeft <= 0 : this.counts.preparedLeft <= 0;
  }

  toggle(spell: ContentSpell) {
    if (this.isSelected(spell.name)) this.remove(spell.name);
    else if (!this.isFull(spell.level)) {
      this.selected = [...this.selected, spell.name];
      this.recount();
    }
  }

  remove(name: string) {
    const n = norm(name);
    this.selected = this.selected.filter((s) => norm(s) !== n);
    this.recount();
  }

  isOpen(name: string) {
    return this.open.has(name);
  }

  toggleOpen(name: string) {
    this.open.has(name) ? this.open.delete(name) : this.open.add(name);
  }

  pendingText(): string {
    const parts: string[] = [];
    const c = this.counts.cantripsLeft;
    const p = this.counts.preparedLeft;
    if (c) parts.push(`aprender ${c} ${c === 1 ? 'truco' : 'trucos'} más`);
    if (p) parts.push(`preparar ${p} ${p === 1 ? 'conjuro' : 'conjuros'} más`);
    return parts.join(' y ');
  }

  overText(): string {
    const parts: string[] = [];
    if (this.counts.cantripsOver) parts.push(`${this.counts.cantripsOver} ${this.counts.cantripsOver === 1 ? 'truco' : 'trucos'}`);
    if (this.counts.preparedOver) parts.push(`${this.counts.preparedOver} ${this.counts.preparedOver === 1 ? 'conjuro' : 'conjuros'}`);
    return parts.join(' y ');
  }

  startEditing() {
    this.editing = true;
    this.saveError = '';
    this.selected = [...(this.character.preparedSpells ?? [])];
    // Empieza en el primer nivel donde quede algo por elegir.
    this.activeLevel = this.counts.cantripsLeft > 0 ? 0 : Math.max(1, this.levels()[0] ?? 1);
    this.recount();
  }

  cancel() {
    this.editing = false;
    this.selected = [...(this.character.preparedSpells ?? [])];
    this.recount();
  }

  save() {
    if (!this.character.id) return;
    this.saving = true;
    this.saveError = '';
    this.characters.updateCharacter(this.character.id, { preparedSpells: this.selected }).subscribe({
      next: (updated) => {
        this.saving = false;
        this.editing = false;
        this.selected = [...(updated.preparedSpells ?? this.selected)];
        this.recount();
        this.spellsChange.emit(this.selected);
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.saving = false;
        this.saveError = apiErrorMessage(err, 'No se pudieron guardar los conjuros. Inténtalo de nuevo.');
        this.cdr.markForCheck();
      },
    });
  }
}
