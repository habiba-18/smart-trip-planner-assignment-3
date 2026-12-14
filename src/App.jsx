import {
  Profiler,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { TripProvider, useTrip } from "./context/TripProvider.jsx";
import { uid, now, matches, currency } from "./utils/helpers.js";
import { saveMutation } from "./services/api.js";
import Header from "./components/Header.jsx";
import Toolbar from "./components/Toolbar.jsx";
import ItineraryBoard from "./components/ItineraryBoard.jsx";
import Toast from "./components/Toast.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
const ActivityDetailModal = lazy(
  () => import("./components/ActivityDetailModal.jsx"),
);
const ConflictModal = lazy(() => import("./components/ConflictModal.jsx"));
function Workspace() {
  // بيانات الرحلة المشتركة تأتي من Context و useReducer.
  const { state, dispatch } = useTrip();
  const tripData = state.present;
  const latestDataRef = useRef(tripData);
  latestDataRef.current = tripData;
  // البحث والتصنيف محفوظان في الرابط، وباقي الاختيارات تخص شكل الشاشة.
  const [query, setQuery] = useState(
    () => new URLSearchParams(location.search).get("q") || "",
  );
  const [tags, setTags] = useState(() =>
    new URLSearchParams(location.search).getAll("tag"),
  );
  const [currencyCode, setCurrency] = useState("L.E.");
  const [theme, setTheme] = useState("Light");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [conflict, setConflict] = useState(null);
  const [pendingDelete, setDelete] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [auditSummary, setAuditSummary] = useState("");
  const inFlight = useRef(new Set());
  const flushRef = useRef(() => {});
  const recordProfilerRender = useCallback(
    (id, phase, actualDuration, baseDuration, startTime, commitTime) => {
      if (!import.meta.env.DEV) return;
      (window.__smartTripProfiler ||= []).push({
        id,
        phase,
        actualDuration,
        baseDuration,
        startTime,
        commitTime,
      });
    },
    [],
  );
  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(""), 3500);
  }, []);
  // حساب الإجمالي وتجميع الأنشطة حسب اليوم للعرض.
  const allTags = useMemo(
    () => [...new Set(tripData.activities.flatMap((a) => a.tags))],
    [tripData.activities],
  );
  const total = useMemo(
    () => tripData.activities.reduce((n, a) => n + Number(a.cost || 0), 0),
    [tripData.activities],
  );
  const byDay = useMemo(
    () =>
      Object.fromEntries(
        tripData.days.map((day) => [
          day.id,
          tripData.activities.filter(
            (a) => a.dayId === day.id || (day.title === "Ideas" && !a.dayId),
          ),
        ]),
      ),
    [tripData.activities, tripData.days],
  );
  // الواجهة تتحدث فورًا؛ هنا نحفظ التغيير ونرجعه إذا فشل الخادم.
  const saveChangeToServer = useCallback(
    async (item) => {
      if (inFlight.current.has(item.id)) return;
      inFlight.current.add(item.id);
      try {
        const result = await saveMutation(item);
        dispatch({ type: "ACK", id: item.id, version: result.version });
        return true;
      } catch (error) {
        if (error.status === 409) {
          setConflict({ item, server: error.server?.server });
          return false;
        }
        dispatch({ type: "ROLLBACK", id: item.id });
        showToast("تعذر الحفظ؛ أعدنا آخر تغيير.");
        return false;
      } finally {
        inFlight.current.delete(item.id);
      }
    },
    [dispatch, showToast],
  );
  const syncPendingChanges = useCallback(async () => {
    if (!navigator.onLine || conflict) return;
    for (const item of state.queue) {
      if (inFlight.current.has(item.id)) continue;
      const ok = await saveChangeToServer(item);
      if (!ok) break;
    }
  }, [state.queue, saveChangeToServer, conflict]);
  flushRef.current = syncPendingChanges;
  useEffect(() => {
    const onlineHandler = () => {
      setOnline(true);
      flushRef.current();
    };
    const offlineHandler = () => setOnline(false);
    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);
    const timer = window.setInterval(() => flushRef.current(), 45000);
    return () => {
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!state.hydrated) return;
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    tags.forEach((t) => p.append("tag", t));
    history.replaceState(
      null,
      "",
      `${location.pathname}${p.size ? "?" + p : ""}`,
    );
  }, [query, tags, state.hydrated]);
  useEffect(() => {
    const onPop = () => {
      const p = new URLSearchParams(location.search);
      setQuery(p.get("q") || "");
      setTags(p.getAll("tag"));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "Dark");
    return () => document.documentElement.classList.askToDelete("dark");
  }, [theme]);
  // كل تعديل يمر من هنا إلى reducer، ثم يبدأ الحفظ.
  const applyTripChange = useCallback(
    (kind, entity, patch, previous = null) => {
      const item = {
        id: uid(),
        kind,
        entity,
        previous,
        version: entity.version || 1,
        lastModifiedAt: now(),
      };
      dispatch({ type: "MUTATE", patch, item });
      if (navigator.onLine) saveChangeToServer(item);
      else showToast("تم الحفظ على الجهاز؛ ستتم المزامنة عند عودة الاتصال.");
    },
    [dispatch, saveChangeToServer, showToast],
  );
  // وظائف التعامل مع الأيام والأنشطة.
  const budgetUpdate = useCallback(
    (v) => {
      const trip = latestDataRef.current.trip,
        entity = {
          ...trip,
          budget: v,
          version: (trip.version || 0) + 1,
          lastModifiedAt: now(),
        };
      applyTripChange("trip", entity, { trip: entity }, trip);
    },
    [applyTripChange],
  );
  const saveActivity = useCallback(
    async (form) => {
      const current = latestDataRef.current,
        previous = current.activities.find((a) => a.id === form.id) || null;
      const entity = {
        ...form,
        id: form.id || uid(),
        version: (previous?.version || 0) + 1,
        lastModifiedAt: now(),
        order: previous?.order ?? current.activities.length,
      };
      applyTripChange(
        "activity",
        entity,
        {
          activities: previous
            ? current.activities.map((a) => (a.id === entity.id ? entity : a))
            : [...current.activities, entity],
        },
        previous,
      );
      setModal(null);
    },
    [applyTripChange],
  );
  const openActivityEditor = useCallback((a) => setModal(a), []),
    askToDelete = useCallback((a) => setDelete(a), []);
  const deleteActivity = useCallback(() => {
    const a = pendingDelete;
    if (!a) return;
    const current = latestDataRef.current,
      entity = {
        ...a,
        deleted: true,
        version: (a.version || 0) + 1,
        lastModifiedAt: now(),
      };
    applyTripChange(
      "activity",
      entity,
      { activities: current.activities.filter((x) => x.id !== a.id) },
      a,
    );
    setDelete(null);
  }, [pendingDelete, applyTripChange]);
  const renameDay = useCallback(
    (id, title) => {
      const current = latestDataRef.current,
        previous = current.days.find((x) => x.id === id);
      if (!previous || !title.trim()) return;
      const entity = {
        ...previous,
        title,
        version: (previous.version || 0) + 1,
        lastModifiedAt: now(),
      };
      applyTripChange(
        "day",
        entity,
        { days: current.days.map((d) => (d.id === id ? entity : d)) },
        previous,
      );
    },
    [applyTripChange],
  );
  const createDay = useCallback(() => {
    const days = latestDataRef.current.days,
      entity = {
        id: uid(),
        title: `Day ${days.length + 1}`,
        archived: false,
        version: 1,
        lastModifiedAt: now(),
      };
    applyTripChange("day", entity, { days: [...days, entity] });
  }, [applyTripChange]);
  const archiveDay = useCallback(
    (id) => {
      const days = latestDataRef.current.days,
        previous = days.find((d) => d.id === id);
      if (!previous) return;
      const entity = {
        ...previous,
        archived: true,
        version: (previous.version || 0) + 1,
        lastModifiedAt: now(),
      };
      applyTripChange(
        "day",
        entity,
        { days: days.map((d) => (d.id === id ? entity : d)) },
        previous,
      );
    },
    [applyTripChange],
  );
  // نقل النشاط بين الأيام وإعادة ترتيبه بالسحب.
  const moveActivityToDay = useCallback(
    (e, dayId) => {
      const activities = latestDataRef.current.activities,
        id = e.dataTransfer.getData("text/plain"),
        a = activities.find((x) => x.id === id);
      if (!a) return;
      const siblings = activities
        .filter((x) => x.dayId === dayId && x.id !== id)
        .sort((x, y) => (x.order || 0) - (y.order || 0));
      const entity = {
        ...a,
        dayId,
        order: siblings.length,
        version: (a.version || 0) + 1,
        lastModifiedAt: now(),
      };
      applyTripChange(
        "activity",
        entity,
        { activities: activities.map((x) => (x.id === id ? entity : x)) },
        a,
      );
      showToast("تم نقل النشاط");
    },
    [applyTripChange, showToast],
  );
  const reorderActivityOnCard = useCallback(
    (e, target, dayId) => {
      const activities = latestDataRef.current.activities,
        id = e.dataTransfer.getData("text/plain");
      if (!id || id === target.id) return;
      const moved = activities.find((x) => x.id === id);
      if (!moved) return;
      const list = activities
        .filter((x) => x.dayId === dayId && x.id !== id)
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      const index = list.findIndex((x) => x.id === target.id);
      list.splice(index < 0 ? list.length : index, 0, { ...moved, dayId });
      const entity = {
        ...moved,
        dayId,
        order: list.findIndex((x) => x.id === id),
        version: (moved.version || 0) + 1,
        lastModifiedAt: now(),
      };
      const replacements = new Map(
        list.map((x, i) => [x.id, { ...x, dayId, order: i }]),
      );
      applyTripChange(
        "activity",
        entity,
        { activities: activities.map((x) => replacements.get(x.id) || x) },
        moved,
      );
      showToast("تم ترتيب النشاط");
    },
    [applyTripChange, showToast],
  );
  const moveActivityWithKeyboard = useCallback(
    (activity, delta) => {
      const activities = latestDataRef.current.activities,
        list = activities
          .filter((x) => x.dayId === activity.dayId)
          .sort((a, b) => (a.order || 0) - (b.order || 0)),
        from = list.findIndex((x) => x.id === activity.id),
        to = Math.max(0, Math.min(list.length - 1, from + delta));
      if (from === to) return;
      const [item] = list.splice(from, 1);
      list.splice(to, 0, item);
      const entity = {
          ...activity,
          order: to,
          version: (activity.version || 0) + 1,
          lastModifiedAt: now(),
        },
        ordered = new Map(list.map((x, i) => [x.id, { ...x, order: i }]));
      applyTripChange(
        "activity",
        entity,
        { activities: activities.map((x) => ordered.get(x.id) || x) },
        activity,
      );
      showToast(`ترتيب ${activity.title}: ${to + 1} من ${list.length}`);
    },
    [applyTripChange, showToast],
  );
  // أدوات التطوير: بيانات تجريبية، فحص الإتاحة، وتصدير القياسات.
  const addSampleActivities = () => {
    const current = latestDataRef.current,
      categories = ["Food", "Transit", "Sightseeing", "Hotel"];
    const samples = Array.from({ length: 550 }, (_, i) => ({
      id: uid(),
      dayId: null,
      title: `${["Visit", "Explore", "Try", "Book"][i % 4]} ${["museum", "market", "cafe", "garden", "walk"][i % 5]} ${i + 1}`,
      notes: `Sample trip activity ${i + 1}`,
      duration: 30 + (i % 8) * 15,
      cost: 100 + (i % 20) * 35,
      tags: [categories[i % 4]],
      order: current.activities.length + i,
      version: 1,
      lastModifiedAt: now(),
    }));
    dispatch({
      type: "MUTATE",
      patch: { activities: [...current.activities, ...samples] },
    });
    showToast("أُضيفت 550 نشاطًا تجريبيًا");
  };
  const runAxeAudit = async () => {
    if (!import.meta.env.DEV) return;
    try {
      const { default: axe } = await import("axe-core");
      const results = await axe.run(document);
      const report = {
        date: new Date().toISOString(),
        url: location.href,
        tool: "axe-core",
        violations: results.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          description: v.description,
          help: v.help,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        passes: results.passes.length,
        incomplete: results.incomplete.length,
      };
      window.__smartTripAxeReport = report;
      const serious = report.violations.filter((v) =>
        ["critical", "serious"].includes(v.impact),
      ).length;
      setAuditSummary(
        `axe-core: ${serious} critical/serious, ${report.violations.length} total violations, ${report.passes} passing rules.`,
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(report, null, 2)], {
          type: "application/json",
        }),
      );
      link.download = "axe-audit-report.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) {
      setAuditSummary(`Audit failed: ${error.message}`);
    }
  };
  const downloadProfilerReport = () => {
    const report = {
      date: new Date().toISOString(),
      activities: latestDataRef.current.activities.length,
      samples: window.__smartTripProfiler || [],
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    link.download = "react-profiler-550.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  // اختيار نسخة التغيير عند حدوث تعارض مع الخادم.
  const keepLocalVersion = async () => {
    const { item, server } = conflict;
    const entity = {
      ...item.entity,
      version: server?.version || item.entity.version,
    };
    try {
      const result = await saveMutation({ ...item, entity });
      dispatch({ type: "ACK", id: item.id, version: result.version, entity });
      setConflict(null);
    } catch {
      showToast("ما زال هناك تعارض؛ جرّبي مرة أخرى بعد المزامنة.");
    }
  };
  const useServerVersion = () => {
    dispatch({
      type: "RESOLVE_SERVER",
      id: conflict.item.id,
      entity: conflict.server,
    });
    setConflict(null);
    showToast("تم استخدام نسخة الخادم");
  };
  useEffect(() => {
    const key = (e) => {
      const el = document.activeElement,
        tag = el?.tagName;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(tag) ||
        el?.isContentEditable
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        dispatch({ type: "UNDO" });
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        dispatch({ type: "REDO" });
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setModal({});
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  if (!state.hydrated)
    return (
      <main className="app mx-auto min-h-screen w-full max-w-[1420px] px-[42px] pt-[38px] pb-[60px] max-[760px]:px-[17px] max-[760px]:pt-6 max-[760px]:pb-10">
        <h1>Loading your trip…</h1>
        <div className="days">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </main>
    );
  return (
    <main className="app mx-auto min-h-screen w-full max-w-[1420px] px-[42px] pt-[38px] pb-[60px] max-[760px]:px-[17px] max-[760px]:pt-6 max-[760px]:pb-10">
      <Header
        trip={tripData.trip}
        total={total}
        count={tripData.activities.filter((a) => !a.deleted).length}
        budget={tripData.trip.budget}
        currencyCode={currencyCode}
        onBudget={budgetUpdate}
        onAdd={() => setModal({})}
        onTheme={() => setTheme(theme === "Light" ? "Dark" : "Light")}
        onCurrency={setCurrency}
        theme={theme}
      />
      {total > tripData.trip.budget && (
        <p className="budget-warning" role="status" aria-live="polite">
          Trip budget exceeded by{" "}
          {currency(total - tripData.trip.budget, currencyCode)}.
        </p>
      )}
      <p aria-live="polite" className="muted">
        {online ? "Online" : "Offline"} · {state.queue.length} pending changes
      </p>
      <Toolbar
        query={query}
        setQuery={setQuery}
        tags={tags}
        setTags={setTags}
        allTags={allTags}
        onAddDay={createDay}
        onUndo={() => dispatch({ type: "UNDO" })}
        onRedo={() => dispatch({ type: "REDO" })}
        onSeed={addSampleActivities}
        onAudit={runAxeAudit}
        onExportProfiler={downloadProfilerReport}
      />
      {auditSummary && (
        <p role="status" aria-live="polite">
          {auditSummary}
        </p>
      )}
      <p className="muted" aria-live="polite">
        Trip total: {currency(total, currencyCode)} ·{" "}
        {tripData.activities.filter((a) => matches(a, query, tags)).length}{" "}
        matching activities
      </p>
      <Profiler id="ItineraryBoard" onRender={recordProfilerRender}>
        <ItineraryBoard
          days={tripData.days.filter((d) => !d.archived)}
          activitiesByDay={byDay}
          query={query}
          tags={tags}
          currencyCode={currencyCode}
          onRename={renameDay}
          onArchive={archiveDay}
          onDrop={moveActivityToDay}
          onDropOnCard={reorderActivityOnCard}
          onEdit={openActivityEditor}
          onDelete={askToDelete}
          onMove={moveActivityWithKeyboard}
        />
      </Profiler>
      {tripData.days.every((d) => d.archived) && (
        <p>No days yet. Add a day to start planning.</p>
      )}
      {modal !== null && (
        <Suspense
          fallback={
            <div className="modalback">
              <section className="modal">Loading editor…</section>
            </div>
          }
        >
          <ActivityDetailModal
            activity={modal?.id ? modal : null}
            days={tripData.days.filter((d) => !d.archived)}
            onSave={saveActivity}
            onClose={() => setModal(null)}
          />
        </Suspense>
      )}
      {conflict && (
        <Suspense fallback={<p>Loading conflict details…</p>}>
          <ConflictModal
            local={conflict.item.entity}
            server={conflict.server}
            onKeep={keepLocalVersion}
            onUseServer={useServerVersion}
            onClose={() => setConflict(null)}
          />
        </Suspense>
      )}
      {pendingDelete && (
        <ConfirmDialog
          title={`Delete ${pendingDelete.title}?`}
          onConfirm={deleteActivity}
          onCancel={() => setDelete(null)}
        />
      )}
      <div aria-live="polite" className="sr-only">
        {toast}
      </div>
      <Toast message={toast} />
    </main>
  );
}
export default function App() {
  return (
    <TripProvider>
      <ErrorBoundary>
        <Workspace />
      </ErrorBoundary>
    </TripProvider>
  );
}
