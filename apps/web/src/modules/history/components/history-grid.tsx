import { AG_GRID_LOCALE_EN, AG_GRID_LOCALE_FR } from '@ag-grid-community/locale';
import { AgGridReact } from 'ag-grid-react';
import { motion } from 'motion/react';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';

import type { LifetimeDay } from '@repo/contracts';

import { useTheme } from '../../layout/hooks/use-theme.hook.js';
import { agThemeDark, agThemeLight } from '../../ui/constants/ag-grid-theme.js';
import { useHistoryGrid } from '../hooks/use-history-grid.hook.js';

const GRID_LOCALES = { fr: AG_GRID_LOCALE_FR, en: AG_GRID_LOCALE_EN };

type HistoryGridProps = {
  data: LifetimeDay[];
};

export const HistoryGrid: FunctionComponent<HistoryGridProps> = ({ data }) => {
  const { theme } = useTheme();
  const { i18n } = useTranslation();
  const language = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const { columnDefs, gridOptions, onGridReady } = useHistoryGrid();

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-elevated overflow-hidden"
      style={{ height: 'calc(100vh - 140px)' }}
    >
      <div className="w-full h-full">
        <AgGridReact
          // The texts of the grid are only read when it is created: a new language, a new grid.
          key={language}
          localeText={GRID_LOCALES[language]}
          gridOptions={gridOptions}
          theme={theme === 'dark' ? agThemeDark : agThemeLight}
          columnDefs={columnDefs}
          rowData={data}
          pagination={true}
          paginationPageSize={50}
          paginationPageSizeSelector={[25, 50, 100, 500]}
          onGridReady={onGridReady}
          getRowId={(params) => String(params.data.date)}
        />
      </div>
    </motion.div>
  );
};
