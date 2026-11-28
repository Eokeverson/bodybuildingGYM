import os
from academia import app, db, bcrypt
from academia.models import Instrutor

with app.app_context():
    db.create_all()
    admin = Instrutor.query.filter_by(email='admin@ironfit.com').first()
    if not admin:
        senha = bcrypt.generate_password_hash('admin123').decode('utf-8')
        admin = Instrutor(
            nome='Admin',
            email='admin@ironfit.com',
            senha=senha,
            telefone='71999999999',
            is_admin=True
        )
        db.session.add(admin)
        db.session.commit()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', 5000)), debug=True)
