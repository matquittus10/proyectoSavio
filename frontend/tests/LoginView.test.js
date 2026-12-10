import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import LoginView from '../src/views/LoginView.vue';

const pushMock = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock })
}));

describe('Vista LoginView', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    pushMock.mockReset();
  });

  it('muestra las 4 cuentas de demostración del Inception Deck y rellena el formulario al pulsar', async () => {
    const wrapper = mount(LoginView);
    const botonesDemo = wrapper.findAll('.demo-btn');
    expect(botonesDemo.length).toBe(4);

    await botonesDemo[0].trigger('click');
    const inputEmail = wrapper.find('#email');
    expect(inputEmail.element.value).toBe('sofia@savio.edu');
  });
});
