import { HlmNativeSelect } from "@spartan-ng/helm/native-select";
import { HlmButton } from "@spartan-ng/helm/button";
import { HlmInput } from "@spartan-ng/helm/input";
import { HlmDialogImports } from "@spartan-ng/helm/dialog";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideCalendarDays,
  lucideKanban,
  lucidePlus,
  lucideSearch,
  lucideTrash2,
} from "@ng-icons/lucide";
import {
  Component,
  ElementRef,
  signal,
  computed,
  effect,
  inject,
  viewChild,
  provideZonelessChangeDetection,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
} from "@angular/common/http";
import { firstValueFrom } from "rxjs";
interface Entity {
  id: string;
  createdAt: string;
}
class Api {
  private http = inject(HttpClient);
  async get<T>(path: string): Promise<T> {
    return (await firstValueFrom(this.http.get<{ data: T }>("/api/" + path)))
      .data;
  }
  async send<T>(method: string, path: string, body: unknown = {}): Promise<T> {
    return (
      await firstValueFrom(
        this.http.request<{ data: T }>(method, "/api/" + path, { body }),
      )
    ).data;
  }
}
interface Board extends Entity {
  name: string;
  description: string;
}
interface Stage extends Entity {
  boardId: string;
  name: string;
  position: number;
}
interface Card extends Entity {
  stageId: string;
  position: number;
  title: string;
  description: string;
  assignee: string;
  label: string;
  priority: string;
  dueDate: string | null;
}
interface BoardDetail {
  board: Board;
  stages: { stage: Stage; cards: Card[] }[];
}
@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    FormsModule,
    HlmButton,
    HlmInput,
    HlmNativeSelect,
    HlmDialogImports,
    NgIcon,
  ],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideCalendarDays,
      lucideKanban,
      lucidePlus,
      lucideSearch,
      lucideTrash2,
    }),
  ],
  templateUrl: "./app.html",
  host: { "(document:keydown.escape)": "close()" },
})
class AppComponent {
  error = signal("");
  busy = signal(false);
  ready = signal(false);
  panel = signal("");
  addingStage = signal(false);
  query = signal("");
  api = new Api();
  async run(fn: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      await fn();
    } catch (e) {
      this.error.set(
        e instanceof HttpErrorResponse
          ? e.error?.error ||
              "Sunucuya ulaşılamadı. API bağlantısını kontrol edin."
          : e instanceof Error
            ? e.message
            : "İşlem tamamlanamadı.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  close() {
    this.panel.set("");
    this.addingStage.set(false);
  }
  // A due date is a calendar day ("2027-02-28" parses as UTC midnight); formatting it in the
  // viewer's zone would show the previous day west of UTC.
  date(d: string) {
    return new Date(d).toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  boards = signal<Board[]>([]);
  detail = signal<BoardDetail | null>(null);
  filter = signal("");
  editing: Card | null = null;
  dragged = "";
  dragging = signal("");
  over = signal<{ stage: string; card: string } | null>(null);
  stageInput = viewChild<ElementRef<HTMLInputElement>>("stageInput");
  boardName = "";
  boardDescription = "";
  stageName = "";
  card = {
    stageId: "",
    title: "",
    description: "",
    assignee: "",
    label: "Genel",
    priority: "NORMAL",
    dueDate: "",
  };
  all = computed(() => this.detail()?.stages.flatMap((x) => x.cards) || []);
  done = computed(() => this.detail()?.stages.at(-1)?.cards.length || 0);
  progress = computed(() =>
    this.all().length ? Math.round((this.done() / this.all().length) * 100) : 0,
  );
  filtered = computed(() => this.query() !== "" || this.filter() !== "");
  shown = computed(() => this.visible(this.all()).length);
  constructor() {
    void this.run(async () => {
      this.boards.set(await this.api.get<Board[]>("boards"));
      if (this.boards()[0]) await this.load(this.boards()[0].id);
    }).finally(() => this.ready.set(true));
    effect(() => this.stageInput()?.nativeElement.focus());
  }
  // The same label always gets the same tone.
  tone(label: string) {
    return (
      [...label].reduce((n, ch) => (n * 23 + ch.codePointAt(0)!) % 9973, 0) % 6
    );
  }
  initials(name: string) {
    return name.slice(0, 2).toLocaleUpperCase("tr");
  }
  overdue(c: Card) {
    return (
      !!c.dueDate &&
      c.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10) &&
      c.stageId !== this.detail()?.stages.at(-1)?.stage.id
    );
  }
  lift(id: string) {
    requestAnimationFrame(() => this.dragging.set(id));
  }
  hover(event: DragEvent, stage: string) {
    event.preventDefault();
    if (!this.dragging()) return;
    const card =
      (event.target as HTMLElement).closest<HTMLElement>("[data-card]")
        ?.dataset["card"] ?? "";
    const over = this.over();
    if (over?.stage !== stage || over.card !== card)
      this.over.set({ stage, card });
  }
  leave(event: DragEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const inside =
      event.clientX > box.left &&
      event.clientX < box.right &&
      event.clientY > box.top &&
      event.clientY < box.bottom;
    if (!inside) this.over.set(null);
  }
  settle() {
    this.dragging.set("");
    this.over.set(null);
  }
  clearFilters() {
    this.query.set("");
    this.filter.set("");
  }
  async load(id: string) {
    this.detail.set(await this.api.get<BoardDetail>("boards/" + id));
  }
  select(id: string) {
    void this.run(() => this.load(id));
  }
  visible(cards: Card[]) {
    return cards.filter(
      (c) =>
        (c.title + " " + c.assignee + " " + c.label)
          .toLocaleLowerCase("tr")
          .includes(this.query().toLocaleLowerCase("tr")) &&
        (!this.filter() || c.priority === this.filter()),
    );
  }
  newCard(id = "") {
    this.editing = null;
    this.card = {
      stageId: id || this.detail()?.stages[0]?.stage.id || "",
      title: "",
      description: "",
      assignee: "",
      label: "Genel",
      priority: "NORMAL",
      dueDate: "",
    };
    this.panel.set("card");
  }
  edit(c: Card) {
    this.editing = c;
    this.card = {
      stageId: c.stageId,
      title: c.title,
      description: c.description,
      assignee: c.assignee,
      label: c.label,
      priority: c.priority,
      dueDate: c.dueDate || "",
    };
    this.panel.set("card");
  }
  saveBoard() {
    void this.run(async () => {
      const b = await this.api.send<Board>("POST", "boards", {
        name: this.boardName,
        description: this.boardDescription,
      });
      this.boards.set(await this.api.get<Board[]>("boards"));
      await this.load(b.id);
      this.close();
      this.boardName = "";
      this.boardDescription = "";
    });
  }
  saveStage() {
    void this.run(async () => {
      const id = this.detail()!.board.id;
      await this.api.send("POST", "boards/" + id + "/stages", {
        name: this.stageName,
      });
      await this.load(id);
      this.stageName = "";
      this.addingStage.set(false);
    });
  }
  saveCard() {
    void this.run(async () => {
      const data = { ...this.card, dueDate: this.card.dueDate || null };
      if (this.editing) {
        await this.api.send("PUT", "cards/" + this.editing.id, data);
        if (this.editing.stageId !== this.card.stageId)
          await this.api.send("PATCH", "cards/" + this.editing.id + "/move", {
            stageId: this.card.stageId,
          });
      } else await this.api.send("POST", "cards", data);
      await this.load(this.detail()!.board.id);
      this.close();
    });
  }
  remove() {
    if (!this.editing || !confirm("Bu görev silinsin mi?")) return;
    void this.run(async () => {
      await this.api.send("DELETE", "cards/" + this.editing!.id);
      await this.load(this.detail()!.board.id);
      this.close();
    });
  }
  // Dropping on a stage sends the card to its end; dropping on a card puts it before that card.
  drop(event: DragEvent, stageId: string, cards: Card[] = [], before?: Card) {
    event.preventDefault();
    event.stopPropagation();
    const id = this.dragged;
    this.dragged = "";
    if (!id || id === before?.id) return;
    const position = before
      ? cards.filter((c) => c.id !== id).indexOf(before)
      : undefined;
    void this.run(async () => {
      await this.api.send("PATCH", "cards/" + id + "/move", {
        stageId,
        position,
      });
      await this.load(this.detail()!.board.id);
    });
  }
}
bootstrapApplication(AppComponent, {
  providers: [provideHttpClient(), provideZonelessChangeDetection()],
}).catch(console.error);
