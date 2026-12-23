import { OptionValue } from 'src/modules/customization-system';
import { ProductionTimeOptionCardData } from './production-time-option-card-data.interface';

export interface ProductionTimeCardEntry {
  key: string,
  value: OptionValue,
  data?: ProductionTimeOptionCardData,
  placeholder: boolean
}
