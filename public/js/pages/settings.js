// Page: Settings (App Config, Map Config, Offline Timeout, Categories CRUD, Theme, User RBAC Management)
window.IoTPages = window.IoTPages || {};

window.IoTPages.settings = (() => {
  async function render(container) {
    const esc = IoTState.escapeHtml;
    const s = IoTState.state.settings;
    const categories = IoTState.state.categories;
    const isAdmin = IoTState.isAdmin();

    let users = [];
    if (isAdmin) {
      try {
        const uRes = await IoTApi.getUsers();
        users = uRes.users || [];
      } catch {}
    }

    container.innerHTML = `
      <div class="p-4 lg:p-6 max-w-[1400px] mx-auto space-y-6">
        <div>
          <h1 class="font-display font-bold text-2xl text-[#0F172A] dark:text-white">System Settings</h1>
          <p class="text-sm text-[#64748B] dark:text-slate-400">Configure application parameters, map defaults, offline timeout, categories, and user roles</p>
        </div>

        ${!isAdmin ? `
          <div class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2.5">
            <i data-lucide="shield-alert" class="w-4 h-4 shrink-0"></i>
            <span>You are signed in as <strong>${esc(IoTState.state.user?.role)}</strong>. Only Administrators can modify system configuration, categories, and users.</span>
          </div>
        ` : ''}

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Application, Map & Offline Timeout -->
          <form id="settings-general-form" class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">Application, Map &amp; Timeout Configuration</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label class="block font-semibold mb-1">Application Name</label>
                <input id="set-app-name" type="text" ${!isAdmin ? 'disabled' : ''} value="${esc(s.appName || 'Dashboard KMTek')}"
                  class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Device Offline Timeout (seconds)</label>
                <input id="set-timeout" type="number" min="15" ${!isAdmin ? 'disabled' : ''} value="${s.offlineTimeoutSeconds || 120}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Default Map Latitude</label>
                <input id="set-lat" type="number" step="any" ${!isAdmin ? 'disabled' : ''} value="${s.mapDefaultLat ?? -2.5489}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Default Map Longitude</label>
                <input id="set-lng" type="number" step="any" ${!isAdmin ? 'disabled' : ''} value="${s.mapDefaultLng ?? 113.9213}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Default Zoom Level</label>
                <input id="set-zoom" type="number" min="2" max="18" ${!isAdmin ? 'disabled' : ''} value="${s.mapDefaultZoom ?? 5}"
                  class="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label class="block font-semibold mb-1">Default Tile Layer</label>
                <select id="set-layer" ${!isAdmin ? 'disabled' : ''} class="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="osm" ${s.mapDefaultLayer === 'osm' ? 'selected' : ''}>OpenStreetMap</option>
                  <option value="carto" ${s.mapDefaultLayer === 'carto' ? 'selected' : ''}>Clean Vector</option>
                  <option value="satellite" ${s.mapDefaultLayer === 'satellite' ? 'selected' : ''}>Satellite</option>
                </select>
              </div>
            </div>

            <div class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs">
                <span class="font-semibold">Theme:</span>
                <button type="button" id="set-theme-light" class="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700">Light</button>
                <button type="button" id="set-theme-dark" class="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700">Dark</button>
              </div>
              ${isAdmin ? `
                <button type="submit" class="px-4 py-2 text-xs font-semibold rounded-lg bg-[#DC2626] hover:bg-red-700 text-white">Save Configuration</button>
              ` : ''}
            </div>
          </form>

          <!-- Device Categories CRUD -->
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white mb-3">Device Categories</h2>
              <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
                ${categories.map(c => `
                  <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 text-xs">
                    <div>
                      <div class="font-semibold text-[#0F172A] dark:text-white">${esc(c.name)}</div>
                      <div class="text-[11px] text-[#64748B]">${esc(c.description || '')}</div>
                    </div>
                    ${isAdmin ? `
                      <button type="button" class="cat-del-btn p-1.5 text-[#64748B] hover:text-[#DC2626] rounded" data-id="${esc(c.id)}" title="Delete Category">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
            ${isAdmin ? `
              <form id="add-cat-form" class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex gap-2">
                <input id="new-cat-name" type="text" required placeholder="New category name..."
                  class="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
                <input id="new-cat-desc" type="text" placeholder="Description"
                  class="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
                <button type="submit" class="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#DC2626] text-white">Add</button>
              </form>
            ` : ''}
          </div>
        </div>

        <!-- User Management (Admin Only) -->
        ${isAdmin ? `
          <div class="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="font-display font-bold text-sm text-[#0F172A] dark:text-white">User Management &amp; Role-Based Access Control</h2>
                <p class="text-xs text-[#64748B]">Roles: Administrator (full), Operator (manage devices &amp; MQTT), Viewer (read-only)</p>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-[#F8FAFC] dark:bg-slate-800/50 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] uppercase text-[11px]">
                  <tr>
                    <th class="py-2.5 px-3">Username</th>
                    <th class="py-2.5 px-3">Name</th>
                    <th class="py-2.5 px-3">Email</th>
                    <th class="py-2.5 px-3">Role</th>
                    <th class="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  ${users.map(u => `
                    <tr>
                      <td class="py-2.5 px-3 font-mono font-semibold">${esc(u.username)}</td>
                      <td class="py-2.5 px-3">${esc(u.name)}</td>
                      <td class="py-2.5 px-3 text-[#64748B]">${esc(u.email)}</td>
                      <td class="py-2.5 px-3">
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 dark:bg-red-950/50 text-[#DC2626]">${esc(u.role)}</span>
                      </td>
                      <td class="py-2.5 px-3 text-right">
                        ${u.id !== IoTState.state.user?.id ? `
                          <button type="button" class="user-del-btn text-[#DC2626] hover:underline" data-id="${esc(u.id)}">Remove</button>
                        ` : '<span class="text-[#64748B]">Current</span>'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <form id="add-user-form" class="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input id="u-username" type="text" required placeholder="Username" class="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              <input id="u-name" type="text" required placeholder="Full Name" class="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              <input id="u-email" type="email" placeholder="Email" class="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              <input id="u-password" type="password" required placeholder="Password" class="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800" />
              <div class="flex gap-2">
                <select id="u-role" class="flex-1 px-2.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="Operator">Operator</option>
                  <option value="Viewer">Viewer</option>
                  <option value="Administrator">Administrator</option>
                </select>
                <button type="submit" class="px-3.5 py-2 rounded-lg bg-[#DC2626] text-white font-semibold">Create</button>
              </div>
            </form>
          </div>
        ` : ''}
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [container] });

    document.getElementById('set-theme-light').addEventListener('click', () => window.IoTApp.setTheme('light'));
    document.getElementById('set-theme-dark').addEventListener('click', () => window.IoTApp.setTheme('dark'));

    if (isAdmin) {
      document.getElementById('settings-general-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await IoTApi.updateSettings({
            appName: document.getElementById('set-app-name').value.trim() || 'Dashboard KMTek',
            offlineTimeoutSeconds: parseInt(document.getElementById('set-timeout').value, 10) || 120,
            mapDefaultLat: parseFloat(document.getElementById('set-lat').value),
            mapDefaultLng: parseFloat(document.getElementById('set-lng').value),
            mapDefaultZoom: parseInt(document.getElementById('set-zoom').value, 10) || 5,
            mapDefaultLayer: document.getElementById('set-layer').value
          });
          IoTState.showToast('Settings saved & device timeouts recalculated', 'success');
          await IoTState.refreshAll();
        } catch (err) { IoTState.showToast(err.message, 'error'); }
      });

      document.getElementById('add-cat-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await IoTApi.createCategory({
            name: document.getElementById('new-cat-name').value.trim(),
            description: document.getElementById('new-cat-desc').value.trim(),
            icon: 'radio'
          });
          IoTState.showToast('Category added', 'success');
          await IoTState.refreshAll();
          render(container);
        } catch (err) { IoTState.showToast(err.message, 'error'); }
      });

      container.querySelectorAll('.cat-del-btn').forEach(btn => btn.addEventListener('click', async () => {
        try {
          await IoTApi.deleteCategory(btn.getAttribute('data-id'));
          IoTState.showToast('Category removed', 'success');
          await IoTState.refreshAll();
          render(container);
        } catch (err) { IoTState.showToast(err.message, 'error'); }
      }));

      document.getElementById('add-user-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await IoTApi.createUser({
            username: document.getElementById('u-username').value.trim(),
            name: document.getElementById('u-name').value.trim(),
            email: document.getElementById('u-email').value.trim(),
            password: document.getElementById('u-password').value,
            role: document.getElementById('u-role').value
          });
          IoTState.showToast('User created', 'success');
          render(container);
        } catch (err) { IoTState.showToast(err.message, 'error'); }
      });

      container.querySelectorAll('.user-del-btn').forEach(btn => btn.addEventListener('click', async () => {
        try {
          await IoTApi.deleteUser(btn.getAttribute('data-id'));
          IoTState.showToast('User removed', 'success');
          render(container);
        } catch (err) { IoTState.showToast(err.message, 'error'); }
      }));
    }
  }

  function destroy() {}

  return { render, destroy };
})();
