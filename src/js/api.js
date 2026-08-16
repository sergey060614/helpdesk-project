const API_URL = 'http://localhost:7070';

export class HelpDeskAPI {
    static async getAllTickets() {
        const response = await fetch(`${API_URL}/?method=allTickets`);
        return await response.json();
    }

    static async getTicketById(id) {
        const response = await fetch(`${API_URL}/?method=ticketById&id=${id}`);
        return await response.json();
    }

    static async createTicket(name, description, status = false) {
        const response = await fetch(`${API_URL}/?method=createTicket`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, description, status })
        });
        return await response.json();
    }

    static async updateTicket(id, name, description, status) {
        const response = await fetch(`${API_URL}/?method=updateById&id=${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, description, status })
        });
        return await response.json();
    }

    static async deleteTicket(id) {
        const response = await fetch(`${API_URL}/?method=deleteById&id=${id}`);
        if (response.status === 204) {
            return true;
        }
        return response.ok;
    }
}
