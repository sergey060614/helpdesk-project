import '../css/styles.css';
import { HelpDeskAPI } from './api.js';

class HelpDeskApp {
    constructor() {
        this.container = document.getElementById('tickets-container');
        this.addBtn = document.getElementById('add-ticket-btn');
        this.modal = document.getElementById('ticket-modal');
        this.modalTitle = document.getElementById('modal-title');
        this.form = document.getElementById('ticket-form');
        this.cancelBtn = document.getElementById('modal-cancel-btn');
        
        this.deleteModal = document.getElementById('delete-modal');
        this.deleteCancelBtn = document.getElementById('delete-cancel-btn');
        this.deleteConfirmBtn = document.getElementById('delete-confirm-btn');
        this.spinner = document.getElementById('loading-spinner');

        this.currentDeleteId = null;
        this.init();
    }

    async init() {
        this.addBtn.addEventListener('click', () => this.openAddModal());
        this.cancelBtn.addEventListener('click', () => this.closeModal());
        this.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        this.deleteCancelBtn.addEventListener('click', () => this.closeDeleteModal());
        this.deleteConfirmBtn.addEventListener('click', () => this.handleDeleteConfirm());

        await this.loadTickets();
    }

    showSpinner() {
        if (this.spinner) this.spinner.classList.add('active');
    }

    hideSpinner() {
        if (this.spinner) this.spinner.classList.remove('active');
    }

    async loadTickets() {
        this.showSpinner();
        try {
            const tickets = await HelpDeskAPI.getAllTickets();
            this.renderTickets(tickets);
        } catch (e) {
            console.error('Ошибка загрузки:', e);
        } finally {
            this.hideSpinner();
        }
    }

    renderTickets(tickets) {
        this.container.innerHTML = '';
        if (tickets.length === 0) {
            this.container.innerHTML = '<div style="color: #333; text-align: center; padding: 20px;">Нет активных тикетов</div>';
            return;
        }

        tickets.forEach(ticket => {
            const ticketEl = document.createElement('div');
            ticketEl.className = 'ticket-row';
            ticketEl.dataset.id = ticket.id;

            const dateObj = new Date(ticket.created);
            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = String(dateObj.getFullYear()).slice(-2);
            const hours = String(dateObj.getHours()).padStart(2, '0');
            const minutes = String(dateObj.getMinutes()).padStart(2, '0');
            const dateStr = `${day}.${month}.${year} ${hours}:${minutes}`;

            ticketEl.innerHTML = `
                <div class="ticket-header-line">
                    <div class="status-circle ${ticket.status ? 'checked' : ''}"></div>
                    <div class="ticket-title">${ticket.name}</div>
                    <div class="ticket-timestamp">${dateStr}</div>
                    <div class="control-buttons">
                        <button class="circle-btn action-edit" title="Редактировать">&#9998;</button>
                        <button class="circle-btn action-delete" title="Удалить">x</button>
                    </div>
                </div>
                <div class="ticket-full-desc"></div>
            `;

            this.addTicketListeners(ticketEl, ticket);
            this.container.appendChild(ticketEl);
        });
    }

    addTicketListeners(element, ticket) {
        const statusEl = element.querySelector('.status-circle');
        const editBtn = element.querySelector('.action-edit');
        const deleteBtn = element.querySelector('.action-delete');
        const descContainer = element.querySelector('.ticket-full-desc');

        element.addEventListener('click', async (e) => {
            if (e.target.closest('.control-buttons') || e.target.classList.contains('status-circle')) {
                return;
            }
            
            if (descContainer.classList.contains('show')) {
                descContainer.classList.remove('show');
            } else {
                this.showSpinner();
                try {
                    const fullTicket = await HelpDeskAPI.getTicketById(ticket.id);
                    descContainer.textContent = fullTicket.description || 'Описание отсутствует';
                    descContainer.classList.add('show');
                } catch (err) {
                    console.error('Ошибка загрузки описания:', err);
                } finally {
                    this.hideSpinner();
                }
            }
        });

        statusEl.addEventListener('click', async (e) => {
            e.stopPropagation();
            this.showSpinner();
            const newStatus = !ticket.status;
            try {
                const fullTicket = await HelpDeskAPI.getTicketById(ticket.id);
                await HelpDeskAPI.updateTicket(ticket.id, ticket.name, fullTicket.description, newStatus);
                await this.loadTickets();
            } catch (err) {
                console.error('Ошибка изменения статуса:', err);
                this.hideSpinner();
            }
        });

        editBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            this.showSpinner();
            try {
                const fullTicket = await HelpDeskAPI.getTicketById(ticket.id);
                this.openEditModal(fullTicket);
            } catch (err) {
                console.error('Ошибка:', err);
            } finally {
                this.hideSpinner();
            }
        });

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openDeleteModal(ticket.id);
        });
    }

    openAddModal() {
        this.form.reset();
        document.getElementById('ticket-id').value = '';
        this.modalTitle.textContent = 'Добавить тикет';
        this.modal.classList.add('active');
    }

    openEditModal(ticket) {
        this.form.reset();
        document.getElementById('ticket-id').value = ticket.id;
        document.getElementById('ticket-name').value = ticket.name;
        document.getElementById('ticket-description').value = ticket.description || '';
        this.modalTitle.textContent = 'Изменить тикет';
        this.modal.classList.add('active');
    }

    closeModal() {
        this.modal.classList.remove('active');
    }

    openDeleteModal(id) {
        this.currentDeleteId = id;
        this.deleteModal.classList.add('active');
    }

    closeDeleteModal() {
        this.deleteModal.classList.remove('active');
        this.currentDeleteId = null;
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('ticket-id').value;
        const name = document.getElementById('ticket-name').value.trim();
        const description = document.getElementById('ticket-description').value.trim();

        this.showSpinner();
        try {
            if (id) {
                const tickets = await HelpDeskAPI.getAllTickets();
                const oldTicket = tickets.find(t => t.id === id);
                await HelpDeskAPI.updateTicket(id, name, description, oldTicket ? oldTicket.status : false);
            } else {
                await HelpDeskAPI.createTicket(name, description, false);
            }
            this.closeModal();
            await this.loadTickets();
        } catch (err) {
            console.error('Ошибка сохранения:', err);
            this.hideSpinner();
        }
    }

    async handleDeleteConfirm() {
        if (!this.currentDeleteId) return;
        this.showSpinner();
        try {
            const success = await HelpDeskAPI.deleteTicket(this.currentDeleteId);
            if (success) {
                this.closeDeleteModal();
                await this.loadTickets();
            }
        } catch (err) {
            console.error('Ошибка удаления:', err);
            this.hideSpinner();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HelpDeskApp();
});
