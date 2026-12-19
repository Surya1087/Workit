import { X } from "lucide-react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import { Notice } from "../ui/Feedback";
import Dialog from '../ui/Dialog';
import { useState } from 'react';

const AdvancedGigFilters = ({ onFilterChange, initial, onClose }) => {
  const [minBudget, setMinBudget] = useState(initial.minBudget);
  const [maxBudget, setMaxBudget] = useState(initial.maxBudget);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [endDate, setEndDate] = useState(initial.endDate);

  const [error, setError] = useState('');
  const handleApply = () => {
    if (+minBudget < 0 || +maxBudget < 0 || (minBudget && maxBudget && +minBudget > +maxBudget)) {
      return setError('Enter non-negative budgets with the minimum first.');
    }
    if (startDate && endDate && startDate > endDate) return setError('Choose an end date on or after the start date.');
    onFilterChange({
      minBudget,
      maxBudget,
      startDate,
      endDate,
    });
    onClose();
  };

  const handleReset = () => {
    setMinBudget('');
    setMaxBudget('');
    setStartDate('');
    setEndDate('');
    onFilterChange({
      minBudget: '',
      maxBudget: '',
      startDate: '',
      endDate: '',
    });
    onClose();
  };

  return (
    <Dialog label="Advanced filters" onDismiss={onClose}>
      <form className="inset form-stack" onSubmit={event => { event.preventDefault(); handleApply(); }}>
        <div className="flex items-center justify-between">
          <h2>Filters</h2>
          <Button size="icon" variant="ghost" aria-label="Close filters" onClick={onClose}><X size={20} /></Button>
        </div>
        <fieldset className="grid grid-cols-2 gap-3 min-w-0">
          <legend className="mb-2">Budget (USD)</legend>
          <label className="hint">Minimum
            <Input type="number" aria-label="Minimum budget" min="0" step="any" value={minBudget} onChange={event => setMinBudget(event.target.value)} />
          </label>
          <label className="hint">Maximum
            <Input type="number" aria-label="Maximum budget" min="0" step="any" value={maxBudget} onChange={event => setMaxBudget(event.target.value)} />
          </label>
        </fieldset>
        <fieldset className="grid sm:grid-cols-2 gap-3 min-w-0">
          <legend className="mb-2">Date posted (UTC)</legend>
          <label className="hint">From
            <Input type="date" aria-label="Posted on or after" value={startDate} onChange={event => setStartDate(event.target.value)} />
          </label>
          <label className="hint">To
            <Input type="date" aria-label="Posted on or before" value={endDate} onChange={event => setEndDate(event.target.value)} />
          </label>
        </fieldset>
        {error && <Notice>{error}</Notice>}
        <div className="actions justify-between">
          <Button variant="ghost" onClick={handleReset}>Reset</Button>
          <Button type="submit">Apply filters</Button>
        </div>
      </form>
    </Dialog>
  );
};

export default AdvancedGigFilters;
