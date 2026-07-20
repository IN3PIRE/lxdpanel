import { useEffect, useRef, useState, useCallback } from 'react';
import clsx from 'clsx';
import {
  ArrowDownIcon,
  ClipboardDocumentIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import Spinner from '@/components/ui/Spinner';
import { containerService } from '@/services/container';

interface ContainerLogsProps {
  containerId: string;
  autoScroll?: boolean;
}

const TAIL_OPTIONS = [
  { label: '50 lines', value: 50 },
  { label: '100 lines', value: 100 },
  { label: '200 lines', value: 200 },
  { label: 'All', value: undefined },
] as const;

export default function ContainerLogs({
  containerId,
  autoScroll: initialAutoScroll = true,
}: ContainerLogsProps) {
  const [logs, setLogs] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [tail, setTail] = useState<number | undefined>(100);
  const [autoScroll, setAutoScroll] = useState(initialAutoScroll);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await containerService.getLogs(containerId, tail);
      setLogs(data);
    } catch {
      setLogs('Failed to load logs');
    } finally {
      setIsLoading(false);
    }
  }, [containerId, tail]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(logs);
      toast.success('Logs copied to clipboard');
    } catch {
      toast.error('Failed to copy logs');
    }
  };

  const handleClear = () => {
    setLogs('');
  };

  const logLines = logs
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\s+(.*)/);
      if (match) {
        return {
          timestamp: match[1],
          content: match[2],
        };
      }
      return { timestamp: null, content: line };
    });

  return (
    <div className="rounded-xl border border-surface-200 dark:border-surface-700 overflow-hidden bg-surface-950">
      <div className="flex items-center justify-between px-4 py-2.5 bg-surface-900 dark:bg-surface-900 border-b border-surface-700">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-surface-200">Container Logs</h3>
          {isLoading && <Spinner size="sm" />}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={tail ?? 'all'}
            onChange={(e) => setTail(e.target.value === 'all' ? undefined : parseInt(e.target.value))}
            className="bg-surface-800 text-surface-300 text-xs rounded-lg border border-surface-600 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
          >
            {TAIL_OPTIONS.map((opt) => (
              <option key={String(opt.value)} value={opt.value ?? 'all'}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={clsx(
              'p-1.5 rounded-lg transition-colors',
              autoScroll
                ? 'text-primary-400 bg-primary-900/30'
                : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
            )}
            title="Auto-scroll"
          >
            <ArrowDownIcon className="w-4 h-4" />
          </button>

          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-surface-400 hover:text-surface-200 hover:bg-surface-800 transition-colors"
            title="Copy logs"
          >
            <ClipboardDocumentIcon className="w-4 h-4" />
          </button>

          <button
            onClick={handleClear}
            className="p-1.5 rounded-lg text-surface-400 hover:text-surface-200 hover:bg-surface-800 transition-colors"
            title="Clear logs"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="overflow-auto p-4 font-mono text-xs leading-relaxed max-h-96"
        style={{ backgroundColor: '#09090b', color: '#e4e4e7' }}
      >
        {logLines.length === 0 && !isLoading && (
          <div className="text-surface-500 italic">No logs available</div>
        )}
        {logLines.map((line, idx) => (
          <div key={idx} className="whitespace-pre-wrap break-all hover:bg-white/5">
            {line.timestamp && (
              <span className="text-surface-500 mr-2 select-none">
                {new Date(line.timestamp).toLocaleString()}
              </span>
            )}
            <span>{line.content}</span>
          </div>
        ))}
        {isLoading && logLines.length > 0 && (
          <div className="flex items-center gap-2 py-1 text-surface-500">
            <Spinner size="sm" />
            Loading...
          </div>
        )}
      </div>
    </div>
  );
}
