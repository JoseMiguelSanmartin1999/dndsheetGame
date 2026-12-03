import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/** Todo lo que necesita la hoja impresa, ya calculado por la hoja de personaje. */
export interface PrintSheet {
  name: string;
  player: string;
  classLine: string;
  speciesLine: string;
  background: string;
  level: number;
  xp: number | null;
  proficiencyBonus: string;
  abilities: { name: string; abbr: string; score: number; mod: string; save: string; saveProficient: boolean }[];
  skills: { name: string; abbr: string; mod: string; proficient: boolean }[];
  passivePerception: number;
  armorClass: number;
  armorFormula: string;
  initiative: string;
  speed: string;
  size: string;
  hpMax: number;
  hpCurrent: number;
  hitDice: string;
  heroicInspiration: boolean;
  attacks: { name: string; bonus: string; damage: string; type: string; notes: string }[];
  proficiencies: { label: string; value: string }[];
  features: { name: string; description: string }[];
  feat: { title: string; benefits: string[] } | null;
  inventory: { name: string; quantity: number; equipped: boolean }[];
  gold: number;
  spellcasting: {
    ability: string;
    saveDc: string;
    attack: string;
    slots: { level: number; count: number }[];
    groups: { label: string; spells: { name: string; tags: string; summary: string }[] }[];
  } | null;
  appearance: { label: string; value: string }[];
  physicalDesc: string;
  history: string;
  notes: string;
  generatedOn: string;
}

/**
 * Hoja de personaje para imprimir o guardar como PDF (A4).
 * Solo se ve al imprimir: en pantalla está oculta.
 */
@Component({
  selector: 'app-sheet-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article *ngIf="data as d" class="hoja">
      <!-- PÁGINA 1: personaje y combate -->
      <section class="pagina">
        <header class="cabecera">
          <div class="cabecera-nombre">
            <p class="rotulo">Nombre del personaje</p>
            <h1>{{ d.name }}</h1>
          </div>
          <dl class="cabecera-datos">
            <div><dt>Clase y nivel</dt><dd>{{ d.classLine }}</dd></div>
            <div><dt>Especie</dt><dd>{{ d.speciesLine }}</dd></div>
            <div><dt>Trasfondo</dt><dd>{{ d.background }}</dd></div>
            <div><dt>Jugador</dt><dd>{{ d.player }}</dd></div>
            <div><dt>Experiencia</dt><dd>{{ d.xp ?? '—' }}</dd></div>
            <div><dt>Competencia</dt><dd>{{ d.proficiencyBonus }}</dd></div>
          </dl>
        </header>

        <div class="rejilla-1">
          <!-- Características -->
          <div class="caracteristicas">
            <div *ngFor="let a of d.abilities" class="carac">
              <span class="carac-nombre">{{ a.name }}</span>
              <span class="carac-mod">{{ a.mod }}</span>
              <span class="carac-valor">{{ a.score }}</span>
            </div>
          </div>

          <!-- Salvaciones y habilidades -->
          <div class="columna">
            <div class="caja">
              <h2>Tiradas de salvación</h2>
              <ul class="lista-mod">
                <li *ngFor="let a of d.abilities">
                  <span class="punto" [class.lleno]="a.saveProficient"></span>
                  <span class="mod">{{ a.save }}</span>
                  <span>{{ a.name }}</span>
                </li>
              </ul>
            </div>
            <div class="caja">
              <h2>Habilidades</h2>
              <ul class="lista-mod">
                <li *ngFor="let s of d.skills">
                  <span class="punto" [class.lleno]="s.proficient"></span>
                  <span class="mod">{{ s.mod }}</span>
                  <span>{{ s.name }} <small>({{ s.abbr }})</small></span>
                </li>
              </ul>
            </div>
            <div class="caja fila">
              <span>Percepción pasiva</span><strong>{{ d.passivePerception }}</strong>
            </div>
          </div>

          <!-- Combate -->
          <div class="columna">
            <div class="combate">
              <div class="escudo-ca"><strong>{{ d.armorClass }}</strong><span>CA</span></div>
              <div class="dato"><strong>{{ d.initiative }}</strong><span>Iniciativa</span></div>
              <div class="dato"><strong>{{ d.speed }}</strong><span>Velocidad</span></div>
              <div class="dato"><strong>{{ d.size }}</strong><span>Tamaño</span></div>
            </div>
            <p class="formula">CA: {{ d.armorFormula }}</p>

            <div class="caja pg">
              <h2>Puntos de golpe</h2>
              <div class="pg-filas">
                <div><span>Máximos</span><strong>{{ d.hpMax }}</strong></div>
                <div><span>Actuales</span><strong class="escribir">{{ d.hpCurrent }}</strong></div>
                <div><span>Temporales</span><strong class="escribir"></strong></div>
              </div>
            </div>

            <div class="dos">
              <div class="caja">
                <h2>Dados de golpe</h2>
                <p class="grande">{{ d.hitDice }}</p>
                <p class="nota">Usados: ____</p>
              </div>
              <div class="caja">
                <h2>Salvaciones de muerte</h2>
                <p class="muerte"><span>Éxitos</span><i></i><i></i><i></i></p>
                <p class="muerte"><span>Fallos</span><i></i><i></i><i></i></p>
              </div>
            </div>

            <div class="caja">
              <h2>Ataques</h2>
              <table class="tabla">
                <thead><tr><th>Arma</th><th>Ataque</th><th>Daño</th><th>Notas</th></tr></thead>
                <tbody>
                  <tr *ngFor="let w of d.attacks">
                    <td>{{ w.name }}</td><td class="num">{{ w.bonus }}</td><td>{{ w.damage }} <small>{{ w.type }}</small></td><td class="notas">{{ w.notes }}</td>
                  </tr>
                  <tr *ngIf="d.attacks.length === 0"><td colspan="4" class="vacio">Sin armas equipadas.</td></tr>
                  <tr class="linea"><td></td><td></td><td></td><td></td></tr>
                  <tr class="linea"><td></td><td></td><td></td><td></td></tr>
                </tbody>
              </table>
            </div>

            <div class="caja">
              <h2>Competencias e idiomas</h2>
              <dl class="competencias">
                <div *ngFor="let p of d.proficiencies"><dt>{{ p.label }}</dt><dd>{{ p.value }}</dd></div>
              </dl>
            </div>
          </div>
        </div>
        <footer class="pie">{{ d.name }} · Forja de Héroes · {{ d.generatedOn }}</footer>
      </section>

      <!-- PÁGINA 2: rasgos y equipo -->
      <section class="pagina">
        <header class="cabecera-corta"><h1>{{ d.name }}</h1><span>Rasgos y equipo</span></header>
        <div class="rejilla-2">
          <div class="caja rasgos">
            <h2>Rasgos de clase y especie</h2>
            <div *ngFor="let f of d.features" class="rasgo">
              <h3>{{ f.name }}</h3>
              <p *ngIf="f.description">{{ f.description }}</p>
            </div>
            <div *ngIf="d.feat" class="rasgo">
              <h3>Dote: {{ d.feat.title }}</h3>
              <p *ngFor="let b of d.feat.benefits">{{ b }}</p>
            </div>
          </div>
          <div class="columna">
            <div class="caja">
              <h2>Equipo</h2>
              <table class="tabla">
                <thead><tr><th>Cant.</th><th>Objeto</th><th></th></tr></thead>
                <tbody>
                  <tr *ngFor="let i of d.inventory">
                    <td class="num">{{ i.quantity }}</td><td>{{ i.name }}</td><td class="equipado">{{ i.equipped ? 'Equipado' : '' }}</td>
                  </tr>
                  <tr *ngFor="let l of blankRows(6)" class="linea"><td></td><td></td><td></td></tr>
                </tbody>
              </table>
            </div>
            <div class="caja">
              <h2>Monedas</h2>
              <div class="monedas">
                <div><span>PC</span><strong></strong></div>
                <div><span>PP</span><strong></strong></div>
                <div><span>PE</span><strong></strong></div>
                <div><span>PO</span><strong>{{ d.gold }}</strong></div>
                <div><span>PPT</span><strong></strong></div>
              </div>
            </div>
            <div class="caja">
              <h2>Aspecto</h2>
              <dl class="competencias">
                <div *ngFor="let a of d.appearance"><dt>{{ a.label }}</dt><dd>{{ a.value }}</dd></div>
              </dl>
              <p class="texto">{{ d.physicalDesc || '' }}</p>
            </div>
            <div class="caja">
              <h2>Notas</h2>
              <p class="texto">{{ d.notes }}</p>
              <div class="renglones"><i *ngFor="let l of blankRows(5)"></i></div>
            </div>
          </div>
        </div>
        <footer class="pie">{{ d.name }} · Forja de Héroes · {{ d.generatedOn }}</footer>
      </section>

      <!-- PÁGINA 3: conjuros -->
      <section *ngIf="d.spellcasting as s" class="pagina pagina-magia">
        <header class="cabecera-corta"><h1>{{ d.name }}</h1><span>Conjuros</span></header>
        <div class="magia">
          <div class="dato"><strong>{{ s.ability }}</strong><span>Aptitud mágica</span></div>
          <div class="dato"><strong>{{ s.saveDc }}</strong><span>CD de salvación</span></div>
          <div class="dato"><strong>{{ s.attack }}</strong><span>Ataque de conjuro</span></div>
          <div class="espacios">
            <span class="espacios-titulo">Espacios de conjuro</span>
            <div *ngFor="let slot of s.slots" class="espacio">
              <span>Nv {{ slot.level }}</span>
              <span class="circulos"><i *ngFor="let c of blankRows(slot.count)"></i></span>
            </div>
          </div>
        </div>
        <div class="conjuros">
          <div *ngFor="let g of s.groups" class="caja grupo">
            <h2>{{ g.label }}</h2>
            <div *ngFor="let sp of g.spells" class="conjuro">
              <p class="conjuro-titulo"><span class="punto"></span><strong>{{ sp.name }}</strong> <small>{{ sp.tags }}</small></p>
              <p *ngIf="sp.summary">{{ sp.summary }}</p>
            </div>
          </div>
          <p *ngIf="s.groups.length === 0" class="vacio">Aún no hay conjuros elegidos.</p>
        </div>
        <footer class="pie">{{ d.name }} · Forja de Héroes · {{ d.generatedOn }}</footer>
      </section>

      <!-- PÁGINA 4: historia -->
      <section *ngIf="d.history" class="pagina">
        <header class="cabecera-corta"><h1>{{ d.name }}</h1><span>Historia</span></header>
        <div class="caja historia"><p class="texto">{{ d.history }}</p></div>
        <footer class="pie">{{ d.name }} · Forja de Héroes · {{ d.generatedOn }}</footer>
      </section>
    </article>
  `,
  styles: [`
    :host { display: block; color: #1f1a17; font-family: 'Alegreya Sans', 'Segoe UI', sans-serif; font-size: 9.5pt; line-height: 1.35; }
    .hoja { --tinta: #1f1a17; --suave: #6b5f55; --linea: #b9ab97; --acento: #8a2a12; --fondo: #f6f0e4; --arcano: #4b3f8f; }
    .pagina-magia h2, .pagina-magia .cabecera-corta span { color: var(--arcano); }
    .pagina-magia .cabecera-corta { border-bottom-color: var(--arcano); }
    .pagina-magia .circulos i, .pagina-magia .punto { border-color: var(--arcano); }
    .pagina { position: relative; min-height: 271mm; padding-bottom: 8mm; break-after: page; page-break-after: always; box-sizing: border-box; }
    .pagina:last-child { break-after: auto; page-break-after: auto; }
    h1, h2, h3 { font-family: 'Grenze', Georgia, serif; margin: 0; color: var(--tinta); }
    h2 { font-size: 10.5pt; font-weight: 700; color: var(--acento); border-bottom: 0.6pt solid var(--linea); padding-bottom: 1mm; margin-bottom: 1.8mm; }
    h3 { font-size: 10pt; font-weight: 700; }
    p { margin: 0; }
    small { color: var(--suave); }
    .caja { border: 0.8pt solid var(--linea); border-radius: 2mm; padding: 2.4mm 3mm; break-inside: avoid; }
    .columna { display: grid; gap: 3mm; align-content: start; }

    .cabecera { display: grid; grid-template-columns: 1fr 1.35fr; gap: 4mm; align-items: end; padding-bottom: 3mm; border-bottom: 1.6pt solid var(--acento); margin-bottom: 4mm; }
    .rotulo { font-size: 7.5pt; color: var(--suave); }
    .cabecera h1 { font-size: 26pt; line-height: 1; font-weight: 700; }
    .cabecera-datos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5mm 4mm; margin: 0; }
    .cabecera-datos div { border-bottom: 0.6pt solid var(--linea); padding-bottom: 0.6mm; }
    .cabecera-datos dt { font-size: 7pt; color: var(--suave); }
    .cabecera-datos dd { margin: 0; font-weight: 700; font-size: 9.5pt; }
    .cabecera-corta { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.6pt solid var(--acento); padding-bottom: 2mm; margin-bottom: 4mm; }
    .cabecera-corta h1 { font-size: 18pt; }
    .cabecera-corta span { font-family: 'Grenze', Georgia, serif; font-size: 12pt; color: var(--acento); }

    .rejilla-1 { display: grid; grid-template-columns: 24mm 1fr 1.25fr; gap: 4mm; }
    .caracteristicas { display: grid; gap: 2.5mm; align-content: start; }
    .carac { display: grid; justify-items: center; border: 1pt solid var(--tinta); border-radius: 3mm; padding: 1.5mm 0 0; background: var(--fondo); }
    .carac-nombre { font-size: 7pt; font-weight: 700; }
    .carac-mod { font-family: 'Grenze', Georgia, serif; font-size: 18pt; font-weight: 700; line-height: 1.1; }
    .carac-valor { margin-bottom: -2.2mm; background: #fff; border: 1pt solid var(--tinta); border-radius: 999px; min-width: 9mm; text-align: center; font-weight: 700; font-size: 9pt; }
    .caracteristicas .carac + .carac { margin-top: 2mm; }

    .lista-mod { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6mm; }
    .lista-mod li { display: grid; grid-template-columns: 3mm 8mm 1fr; align-items: center; gap: 1.2mm; }
    .mod { border-bottom: 0.6pt solid var(--linea); text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    .punto { width: 2.4mm; height: 2.4mm; border: 0.8pt solid var(--tinta); border-radius: 50%; display: inline-block; }
    .punto.lleno { background: var(--tinta); }
    .fila { display: flex; justify-content: space-between; align-items: center; }
    .fila strong { font-size: 12pt; }

    .combate { display: grid; grid-template-columns: 1.1fr 1fr 1fr 1fr; gap: 2mm; }
    .dato, .escudo-ca { display: grid; justify-items: center; align-content: center; border: 0.8pt solid var(--linea); border-radius: 2mm; padding: 1.5mm 1mm; text-align: center; }
    .dato strong, .escudo-ca strong { font-family: 'Grenze', Georgia, serif; font-size: 15pt; line-height: 1.1; }
    .dato span, .escudo-ca span { font-size: 7pt; color: var(--suave); }
    .escudo-ca { border: 1.2pt solid var(--tinta); border-radius: 2mm 2mm 50% 50% / 2mm 2mm 35% 35%; background: var(--fondo); }
    .escudo-ca strong { font-size: 20pt; }
    .formula { font-size: 7.5pt; color: var(--suave); margin-top: -1.5mm; }
    .pg-filas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2mm; }
    .pg-filas div { display: grid; gap: 0.5mm; }
    .pg-filas span { font-size: 7pt; color: var(--suave); }
    .pg-filas strong { font-family: 'Grenze', Georgia, serif; font-size: 14pt; border: 0.8pt solid var(--linea); border-radius: 1.5mm; min-height: 9mm; display: grid; place-items: center; }
    .pg-filas strong.escribir { color: #b0a594; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
    .grande { font-family: 'Grenze', Georgia, serif; font-size: 13pt; font-weight: 700; }
    .nota { font-size: 8pt; color: var(--suave); }
    .muerte { display: flex; align-items: center; gap: 1.5mm; font-size: 8pt; }
    .muerte span { width: 11mm; color: var(--suave); }
    .muerte i { width: 3mm; height: 3mm; border: 0.8pt solid var(--tinta); border-radius: 50%; }

    .tabla { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
    .tabla th { text-align: left; font-size: 7pt; color: var(--suave); font-weight: 500; border-bottom: 0.8pt solid var(--tinta); padding: 0.6mm 1mm; }
    .tabla td { border-bottom: 0.5pt solid var(--linea); padding: 1mm; vertical-align: top; }
    .tabla .num { text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .tabla .notas { font-size: 7.5pt; color: var(--suave); }
    .tabla .linea td { height: 4.6mm; }
    .tabla .equipado { font-size: 7.5pt; color: var(--acento); font-weight: 700; text-align: right; }
    .vacio { color: var(--suave); font-style: italic; }
    .competencias { margin: 0; display: grid; gap: 1mm; }
    .competencias div { display: grid; grid-template-columns: 22mm 1fr; gap: 2mm; }
    .competencias dt { color: var(--suave); font-size: 8pt; }
    .competencias dd { margin: 0; }

    .rejilla-2 { display: grid; grid-template-columns: 1.3fr 1fr; gap: 4mm; }
    .rasgos { columns: 1; }
    .rasgo { break-inside: avoid; margin-bottom: 2.2mm; }
    .rasgo p { font-size: 8.5pt; color: #3b332d; white-space: pre-line; margin-top: 0.5mm; }
    .monedas { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1.5mm; text-align: center; }
    .monedas span { font-size: 7pt; color: var(--suave); display: block; }
    .monedas strong { display: block; border: 0.8pt solid var(--linea); border-radius: 1.5mm; min-height: 7mm; line-height: 7mm; }
    .texto { white-space: pre-line; font-size: 9pt; }
    .renglones i { display: block; height: 5.5mm; border-bottom: 0.5pt solid var(--linea); }

    .magia { display: grid; grid-template-columns: 1fr 1fr 1fr 2.4fr; gap: 3mm; margin-bottom: 4mm; }
    .espacios { border: 0.8pt solid var(--linea); border-radius: 2mm; padding: 1.5mm 2.5mm; display: flex; flex-wrap: wrap; gap: 1mm 4mm; align-content: center; }
    .espacios-titulo { width: 100%; font-size: 7pt; color: var(--suave); }
    .espacio { display: flex; gap: 1.2mm; align-items: center; font-size: 8pt; font-weight: 700; }
    .circulos { display: inline-flex; gap: 0.8mm; }
    .circulos i { width: 2.8mm; height: 2.8mm; border: 0.8pt solid var(--tinta); border-radius: 50%; }
    .conjuros { columns: 2; column-gap: 4mm; }
    .grupo { break-inside: auto; margin-bottom: 3mm; display: inline-block; width: 100%; box-sizing: border-box; }
    .conjuro { break-inside: avoid; margin-bottom: 1.6mm; }
    .conjuro-titulo { display: flex; align-items: center; gap: 1.2mm; flex-wrap: wrap; }
    .conjuro p:not(.conjuro-titulo) { font-size: 8pt; color: #3b332d; padding-left: 3.8mm; }
    .historia { min-height: 200mm; }

    .pie { position: absolute; bottom: 0; left: 0; right: 0; font-size: 7pt; color: var(--suave); text-align: center; border-top: 0.5pt solid var(--linea); padding-top: 1mm; }
  `],
})
export class SheetPrintComponent {
  @Input() data: PrintSheet | null = null;

  blankRows(n: number): number[] {
    return Array.from({ length: Math.max(0, n) }, (_, i) => i);
  }
}
