import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import EstadoBadge from '../src/components/EstadoBadge.vue';

describe('Componente EstadoBadge', () => {
  it('renderiza etiqueta y clase correcta para cada estado de entrega', () => {
    const entregado = mount(EstadoBadge, { props: { estado: 'entregado' } });
    expect(entregado.text()).toBe('Entregado');
    expect(entregado.classes()).toContain('badge-entregado');

    const tarde = mount(EstadoBadge, { props: { estado: 'entregado_tarde' } });
    expect(tarde.text()).toBe('Entregado tarde');
    expect(tarde.classes()).toContain('badge-tarde');

    const calificado = mount(EstadoBadge, { props: { estado: 'calificado' } });
    expect(calificado.text()).toBe('Calificado');
    expect(calificado.classes()).toContain('badge-calificado');
  });
});
